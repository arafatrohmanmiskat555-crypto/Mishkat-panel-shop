import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  type AnnouncementRecord,
  type AnnouncementType,
  type Category,
  DEFAULT_STOREFRONT_SETTINGS,
  type DurationGroup,
  type DurationTemplate,
  type FundRequestRecord,
  type LicenseKeyRecord,
  type OrderRecord,
  type OrderStatus,
  type Panel,
  type PanelPricing,
  type PanelStatus,
  type PaymentAccountType,
  type PaymentMethod,
  type PlatformTag,
  type ProductDetails,
  type RootTag,
  type SetupOption,
  STARTER_CATEGORIES,
  STARTER_DURATIONS,
  STARTER_PAYMENT_METHODS,
  type StorefrontSettings,
  type UserKeyRecord,
  type UserProfile,
  type WalletTransactionRecord,
  type WalletTxType,
} from '../types';
import { generateOrderCode, safeId, slugify, toDate } from '../utils/format';

function sortMsDesc(val: unknown): number {
  const dt = toDate(val);
  return dt ? dt.getTime() : 0;
}

// ---------------------------------------------------------------------------
// Storefront Settings & Starter Setup (Admin-initiated, never auto on mount)
// ---------------------------------------------------------------------------
export async function saveStorefrontSettings(
  data: Omit<StorefrontSettings, 'updatedAt'>,
): Promise<void> {
  const path = 'settings/storefront';
  try {
    const payload: Record<string, unknown> = {
      shopName: data.shopName.trim().slice(0, 80),
      tagline: data.tagline.trim().slice(0, 160),
      logoUrl: data.logoUrl.trim().slice(0, 150000),
      bannerUrl: data.bannerUrl.trim().slice(0, 150000),
      noticeBoard: data.noticeBoard.trim().slice(0, 500),
      noticeEnabled: Boolean(data.noticeEnabled),
      supportLabel: (data.supportLabel || '').trim().slice(0, 120),
      supportLink: (data.supportLink || '').trim().slice(0, 300),
      telegramSupportUrl: (data.telegramSupportUrl || '').trim().slice(0, 300),
      telegramGroupUrl: (data.telegramGroupUrl || '').trim().slice(0, 300),
      whatsappSupportUrl: (data.whatsappSupportUrl || '').trim().slice(0, 300),
      autoDeliverEnabled: data.autoDeliverEnabled !== false,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'settings', 'storefront'), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function initializeStarterStorefront(): Promise<void> {
  const path = 'starter-setup';
  try {
    const batch = writeBatch(db);

    const settingsSnap = await getDoc(doc(db, 'settings', 'storefront'));
    if (!settingsSnap.exists()) {
      batch.set(doc(db, 'settings', 'storefront'), {
        ...DEFAULT_STOREFRONT_SETTINGS,
        updatedAt: serverTimestamp(),
      });
    }

    const catSnap = await getDocs(query(collection(db, 'categories'), limit(1)));
    if (catSnap.empty) {
      STARTER_CATEGORIES.forEach((cat) => {
        batch.set(doc(db, 'categories', cat.slug), {
          ...cat,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    const durSnap = await getDocs(query(collection(db, 'durationTemplates'), limit(1)));
    if (durSnap.empty) {
      STARTER_DURATIONS.forEach((dur) => {
        const id = `${dur.group}_${dur.durationHours}h`;
        batch.set(doc(db, 'durationTemplates', id), {
          ...dur,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    const pmSnap = await getDocs(query(collection(db, 'paymentMethods'), limit(1)));
    if (pmSnap.empty) {
      STARTER_PAYMENT_METHODS.forEach((pm) => {
        const id = slugify(pm.name);
        batch.set(doc(db, 'paymentMethods', id), {
          ...pm,
          updatedAt: serverTimestamp(),
        });
      });
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Payment Methods (bKash, Nagad, Rocket, Upay, Custom)
// ---------------------------------------------------------------------------
export async function upsertPaymentMethod(
  id: string | null,
  data: {
    name: string;
    accountNumber: string;
    accountType: PaymentAccountType;
    instructions: string;
    accentColor?: string;
    isEnabled: boolean;
    sortOrder: number;
  },
): Promise<string> {
  const docId = id && /^[a-zA-Z0-9_-]+$/.test(id) ? id : slugify(data.name) || safeId('pm');
  const path = `paymentMethods/${docId}`;
  try {
    await setDoc(doc(db, 'paymentMethods', docId), {
      name: data.name.trim().slice(0, 40),
      accountNumber: data.accountNumber.trim().slice(0, 40),
      accountType: data.accountType,
      instructions: data.instructions.trim().slice(0, 500),
      accentColor: (data.accentColor || '#E50914').trim().slice(0, 20),
      isEnabled: Boolean(data.isEnabled),
      sortOrder: Math.max(0, Math.min(1000, Math.round(data.sortOrder || 0))),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deletePaymentMethod(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'paymentMethods', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `paymentMethods/${id}`);
  }
}

export async function savePaymentMethodsBatch(
  items: {
    id: string;
    name: string;
    accountNumber: string;
    accountType: PaymentAccountType;
    instructions: string;
    accentColor?: string;
    isEnabled: boolean;
    sortOrder: number;
  }[],
): Promise<void> {
  if (items.length === 0) return;
  try {
    const batch = writeBatch(db);
    items.forEach((item, index) => {
      const docId =
        item.id && /^[a-zA-Z0-9_-]+$/.test(item.id)
          ? item.id
          : slugify(item.name) || safeId('pm');
      batch.set(doc(db, 'paymentMethods', docId), {
        name: item.name.trim().slice(0, 40),
        accountNumber: item.accountNumber.trim().slice(0, 40),
        accountType: item.accountType,
        instructions: item.instructions.trim().slice(0, 500),
        accentColor: (item.accentColor || '#E50914').trim().slice(0, 20),
        isEnabled: Boolean(item.isEnabled),
        sortOrder: Math.max(0, Math.min(1000, Math.round(item.sortOrder || index + 1))),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'paymentMethods');
  }
}

// ---------------------------------------------------------------------------
// Categories CRUD
// ---------------------------------------------------------------------------
export async function saveCategory(
  id: string | null,
  data: {
    name: string;
    description: string;
    sortOrder: number;
    isActive: boolean;
  },
): Promise<string> {
  const slug = slugify(data.name);
  const docId = id || `${slug}-${Math.random().toString(36).slice(2, 5)}`;
  const path = `categories/${docId}`;
  try {
    if (id) {
      const existing = await getDoc(doc(db, 'categories', id));
      if (existing.exists()) {
        await updateDoc(doc(db, 'categories', id), {
          name: data.name.trim().slice(0, 60),
          slug,
          description: data.description.trim().slice(0, 240),
          sortOrder: Math.max(0, Math.min(1000, Math.round(data.sortOrder || 0))),
          isActive: Boolean(data.isActive),
          updatedAt: serverTimestamp(),
        });
        return id;
      }
    }
    await setDoc(doc(db, 'categories', docId), {
      name: data.name.trim().slice(0, 60),
      slug,
      description: data.description.trim().slice(0, 240),
      sortOrder: Math.max(0, Math.min(1000, Math.round(data.sortOrder || 0))),
      isActive: Boolean(data.isActive),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Duration Templates CRUD (Hourly / Daily)
// ---------------------------------------------------------------------------
export async function saveDurationTemplate(
  id: string | null,
  data: {
    label: string;
    labelBn?: string;
    group: DurationGroup;
    durationHours: number;
    sortOrder: number;
    isEnabled: boolean;
  },
): Promise<string> {
  const docId = id || `${data.group}_${Math.round(data.durationHours)}h_${Date.now().toString(36).slice(-4)}`;
  const path = `durationTemplates/${docId}`;
  try {
    if (id) {
      const existing = await getDoc(doc(db, 'durationTemplates', id));
      if (existing.exists()) {
        await updateDoc(doc(db, 'durationTemplates', id), {
          label: data.label.trim().slice(0, 40),
          labelBn: (data.labelBn || '').trim().slice(0, 40),
          group: data.group,
          durationHours: Math.max(1, Math.min(87600, Number(data.durationHours))),
          sortOrder: Math.max(0, Math.min(1000, Math.round(data.sortOrder || 0))),
          isEnabled: Boolean(data.isEnabled),
          updatedAt: serverTimestamp(),
        });
        return id;
      }
    }
    await setDoc(doc(db, 'durationTemplates', docId), {
      label: data.label.trim().slice(0, 40),
      labelBn: (data.labelBn || '').trim().slice(0, 40),
      group: data.group,
      durationHours: Math.max(1, Math.min(87600, Number(data.durationHours))),
      sortOrder: Math.max(0, Math.min(1000, Math.round(data.sortOrder || 0))),
      isEnabled: Boolean(data.isEnabled),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDurationTemplate(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'durationTemplates', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `durationTemplates/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Panels & Per-Duration Custom Pricing
// ---------------------------------------------------------------------------
function sanitizeSetupOptions(options?: SetupOption[]): SetupOption[] {
  if (!Array.isArray(options)) return [];
  return options.slice(0, 25).map((opt) => ({
    id: String(opt.id || safeId('opt')).slice(0, 64),
    type: opt.type || 'custom',
    title: String(opt.title || 'Option').trim().slice(0, 80),
    icon: String(opt.icon || 'link').trim().slice(0, 32),
    color: opt.color || 'blue',
    url: (opt.url || '').trim().slice(0, 1200),
    fileName: (opt.fileName || '').trim().slice(0, 120),
    ...(typeof opt.fileSizeBytes === 'number' && Number.isFinite(opt.fileSizeBytes) && opt.fileSizeBytes > 0
      ? { fileSizeBytes: Math.round(opt.fileSizeBytes) }
      : {}),
    ...(opt.storagePath ? { storagePath: String(opt.storagePath).trim().slice(0, 300) } : {}),
    fileData: (opt.fileData || '').slice(0, 250000),
    guideText: (opt.guideText || '').trim().slice(0, 4000),
    enabled: opt.enabled !== false,
  }));
}

function sanitizeProductDetails(details?: ProductDetails): ProductDetails {
  if (!details) return {};
  const extraLinks = Array.isArray(details.extraLinks)
    ? details.extraLinks
        .filter((l) => l && (l.label?.trim() || l.url?.trim()))
        .slice(0, 12)
        .map((l) => ({
          label: String(l.label || 'Link').trim().slice(0, 80),
          url: String(l.url || '').trim().slice(0, 500),
        }))
    : [];
  const screenshots = Array.isArray(details.screenshots)
    ? details.screenshots
        .filter((s) => typeof s === 'string' && s.trim().length > 0)
        .slice(0, 6)
        .map((s) => s.trim().slice(0, 120000))
    : [];
  return {
    usage: (details.usage || '').trim().slice(0, 1000),
    features: (details.features || '').trim().slice(0, 2000),
    howToUse: (details.howToUse || '').trim().slice(0, 3000),
    supportedDevices: (details.supportedDevices || '').trim().slice(0, 500),
    androidVersion: (details.androidVersion || '').trim().slice(0, 120),
    iosCompatibility: (details.iosCompatibility || '').trim().slice(0, 120),
    importantInstructions: (details.importantInstructions || '').trim().slice(0, 2000),
    videoUrl: (details.videoUrl || '').trim().slice(0, 500),
    screenshots,
    extraLinks,
  };
}

export async function savePanel(
  id: string | null,
  data: {
    name: string;
    categoryId: string;
    categoryName: string;
    categoryIds?: string[];
    platformTags?: PlatformTag[];
    rootTags?: RootTag[];
    verified?: boolean;
    logoUrl?: string;
    imageUrl?: string;
    description: string;
    setupOptions?: SetupOption[];
    productDetails?: ProductDetails;
    status: PanelStatus;
    statusMessage?: string;
    featured: boolean;
  },
): Promise<string> {
  const docId = id || safeId('panel');
  const path = `panels/${docId}`;
  const cleanCategoryIds = Array.from(
    new Set((data.categoryIds && data.categoryIds.length > 0 ? data.categoryIds : [data.categoryId]).filter(Boolean)),
  ).slice(0, 30);
  const cleanPlatforms = Array.from(new Set(data.platformTags || [])).slice(0, 10);
  const cleanRoots = Array.from(new Set(data.rootTags || [])).slice(0, 10);
  const cleanSetup = sanitizeSetupOptions(data.setupOptions);
  const cleanDetails = sanitizeProductDetails(data.productDetails);

  try {
    if (id) {
      const existing = await getDoc(doc(db, 'panels', id));
      if (existing.exists()) {
        await updateDoc(doc(db, 'panels', id), {
          name: data.name.trim().slice(0, 100),
          categoryId: data.categoryId,
          categoryName: data.categoryName.trim().slice(0, 60),
          categoryIds: cleanCategoryIds,
          platformTags: cleanPlatforms,
          rootTags: cleanRoots,
          verified: data.verified !== false,
          logoUrl: (data.logoUrl || '').trim().slice(0, 150000),
          imageUrl: (data.imageUrl || '').trim().slice(0, 150000),
          description: data.description.trim().slice(0, 4000),
          setupOptions: cleanSetup,
          productDetails: cleanDetails,
          status: data.status,
          statusMessage: (data.statusMessage || '').trim().slice(0, 200),
          featured: Boolean(data.featured),
          updatedAt: serverTimestamp(),
        });
        return id;
      }
    }
    await setDoc(doc(db, 'panels', docId), {
      name: data.name.trim().slice(0, 100),
      categoryId: data.categoryId,
      categoryName: data.categoryName.trim().slice(0, 60),
      categoryIds: cleanCategoryIds,
      platformTags: cleanPlatforms,
      rootTags: cleanRoots,
      verified: data.verified !== false,
      logoUrl: (data.logoUrl || '').trim().slice(0, 150000),
      imageUrl: (data.imageUrl || '').trim().slice(0, 150000),
      description: data.description.trim().slice(0, 4000),
      setupOptions: cleanSetup,
      productDetails: cleanDetails,
      status: data.status,
      statusMessage: (data.statusMessage || '').trim().slice(0, 200),
      featured: Boolean(data.featured),
      minPrice: 0,
      totalAvailableStock: 0,
      totalSoldStock: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deletePanel(id: string): Promise<void> {
  try {
    const pricingSnap = await getDocs(collection(db, 'panels', id, 'pricing'));
    const batch = writeBatch(db);
    pricingSnap.forEach((p) => batch.delete(p.ref));
    batch.delete(doc(db, 'panels', id));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `panels/${id}`);
  }
}

export async function recalcPanelAggregates(panelId: string): Promise<void> {
  const pricingSnap = await getDocs(collection(db, 'panels', panelId, 'pricing'));
  let minPrice = Number.POSITIVE_INFINITY;
  let totalAvailable = 0;
  let totalSold = 0;

  pricingSnap.forEach((docSnap) => {
    const d = docSnap.data() as PanelPricing;
    if (d.isEnabled && d.price > 0) {
      if (d.price < minPrice) minPrice = d.price;
    }
    if (d.isEnabled) {
      totalAvailable += Number(d.availableStock || 0);
    }
    totalSold += Number(d.soldStock || 0);
  });

  await updateDoc(doc(db, 'panels', panelId), {
    minPrice: Number.isFinite(minPrice) ? minPrice : 0,
    totalAvailableStock: Math.max(0, totalAvailable),
    totalSoldStock: Math.max(0, totalSold),
    updatedAt: serverTimestamp(),
  });
}

export async function getPanelPricing(panelId: string): Promise<PanelPricing[]> {
  try {
    const snap = await getDocs(collection(db, 'panels', panelId, 'pricing'));
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PanelPricing, 'id'>) }));
    return items.sort((a, b) => a.sortOrder - b.sortOrder || a.durationHours - b.durationHours);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `panels/${panelId}/pricing`);
  }
}

export async function savePanelPricing(
  panelId: string,
  duration: DurationTemplate,
  price: number,
  isEnabled: boolean,
): Promise<void> {
  const path = `panels/${panelId}/pricing/${duration.id}`;
  try {
    const ref = doc(db, 'panels', panelId, 'pricing', duration.id);
    const existing = await getDoc(ref);
    const prev = existing.exists() ? (existing.data() as PanelPricing) : null;
    await setDoc(ref, {
      panelId,
      durationId: duration.id,
      durationLabel: duration.label,
      group: duration.group,
      durationHours: duration.durationHours,
      price: Math.max(0, Math.min(1000000, Number(price || 0))),
      isEnabled: Boolean(isEnabled),
      availableStock: prev ? Number(prev.availableStock || 0) : 0,
      soldStock: prev ? Number(prev.soldStock || 0) : 0,
      sortOrder: duration.sortOrder,
      updatedAt: serverTimestamp(),
    });
    await recalcPanelAggregates(panelId);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// License Keys Inventory Vault (Admin Only)
// ---------------------------------------------------------------------------
export async function syncPricingStock(panelId: string, durationId: string): Promise<{ available: number; sold: number }> {
  const keysSnap = await getDocs(
    query(
      collection(db, 'licenseKeys'),
      where('panelId', '==', panelId),
      where('durationId', '==', durationId),
      limit(500),
    ),
  );
  let available = 0;
  let sold = 0;
  keysSnap.forEach((d) => {
    const status = d.data().status;
    if (status === 'available') available += 1;
    else if (status === 'sold') sold += 1;
  });

  const pricingRef = doc(db, 'panels', panelId, 'pricing', durationId);
  const pricingSnap = await getDoc(pricingRef);
  if (pricingSnap.exists()) {
    await updateDoc(pricingRef, {
      availableStock: available,
      soldStock: sold,
      updatedAt: serverTimestamp(),
    });
  }
  await recalcPanelAggregates(panelId);
  return { available, sold };
}

export async function addLicenseKeysBulk(
  panelId: string,
  durationId: string,
  rawKeys: string,
  notes = '',
): Promise<number> {
  const lines = rawKeys
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line.length <= 300);
  const unique = Array.from(new Set(lines));
  if (unique.length === 0) {
    throw new Error('Please enter at least one valid license key.');
  }

  try {
    // Batch up to 400 keys per commit
    const chunkSize = 400;
    for (let i = 0; i < unique.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const keyVal of unique.slice(i, i + chunkSize)) {
        const keyRef = doc(collection(db, 'licenseKeys'));
        batch.set(keyRef, {
          panelId,
          durationId,
          keyValue: keyVal,
          status: 'available',
          notes: notes.trim().slice(0, 200),
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    await syncPricingStock(panelId, durationId);
    return unique.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'licenseKeys');
  }
}

export async function updateLicenseKey(
  keyId: string,
  panelId: string,
  durationId: string,
  updates: { keyValue: string; status: 'available' | 'sold' | 'revoked'; notes: string },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'licenseKeys', keyId), {
      keyValue: updates.keyValue.trim().slice(0, 300),
      status: updates.status,
      notes: updates.notes.trim().slice(0, 200),
    });
    await syncPricingStock(panelId, durationId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `licenseKeys/${keyId}`);
  }
}

export async function deleteLicenseKey(keyId: string, panelId: string, durationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'licenseKeys', keyId));
    await syncPricingStock(panelId, durationId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `licenseKeys/${keyId}`);
  }
}

export async function fetchLicenseKeys(panelId?: string, durationId?: string): Promise<LicenseKeyRecord[]> {
  try {
    const constraints = [];
    if (panelId) constraints.push(where('panelId', '==', panelId));
    if (durationId) constraints.push(where('durationId', '==', durationId));
    constraints.push(limit(300));
    const snap = await getDocs(query(collection(db, 'licenseKeys'), ...constraints));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LicenseKeyRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'licenseKeys');
  }
}

// ---------------------------------------------------------------------------
// Customer Atomic Wallet Purchase (Escrow Order Creation)
// ---------------------------------------------------------------------------
export async function placeOrderWithWallet(params: {
  userId: string;
  userEmail: string;
  userName: string;
  panel: Panel;
  pricing: PanelPricing;
}): Promise<{ orderId: string; orderCode: string }> {
  const { userId, userEmail, userName, panel, pricing } = params;
  const orderRef = doc(collection(db, 'orders'));
  const txRef = doc(db, 'walletTransactions', `purchase_${orderRef.id}`);
  const notifRef = doc(collection(db, 'notifications'));
  const orderCode = generateOrderCode();

  try {
    await runTransaction(db, async (tx) => {
      const userRef = doc(db, 'users', userId);
      const panelRef = doc(db, 'panels', panel.id);
      const pricingRef = doc(db, 'panels', panel.id, 'pricing', pricing.durationId);

      const [userSnap, panelSnap, pricingSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(panelRef),
        tx.get(pricingRef),
      ]);

      if (!userSnap.exists()) throw new Error('Account profile not found. Please sign in again.');
      if (!panelSnap.exists()) throw new Error('This panel is no longer available.');
      if (!pricingSnap.exists()) throw new Error('Selected duration is no longer available.');

      const u = userSnap.data() as UserProfile;
      const p = panelSnap.data() as Panel;
      const pr = pricingSnap.data() as PanelPricing;

      if (u.isBlocked) throw new Error('Your account is restricted. Please contact support.');
      if (p.status === 'maintenance') throw new Error('UNDER MAINTENANCE — Orders are paused.');
      if (p.status === 'updating') throw new Error('PANEL UPDATING — Orders are paused.');
      if (p.status === 'unavailable') throw new Error('TEMPORARILY UNAVAILABLE — Orders are paused.');
      if (!pr.isEnabled) throw new Error('This key duration is currently disabled.');
      if (pr.price <= 0) throw new Error('Price is not configured for this duration.');
      if (pr.availableStock < 1) throw new Error('OUT OF STOCK — No keys available for this duration.');
      if (u.walletBalance < pr.price) {
        throw new Error(`Insufficient wallet balance. Required ৳${pr.price}, available ৳${u.walletBalance}.`);
      }

      const newBalance = Number((u.walletBalance - pr.price).toFixed(2));
      const newSpent = Number((u.totalSpent + pr.price).toFixed(2));

      tx.update(userRef, {
        walletBalance: newBalance,
        totalSpent: newSpent,
        ordersCount: (u.ordersCount || 0) + 1,
        lastDebitOrderId: orderRef.id,
        lastDebitAmount: pr.price,
        updatedAt: serverTimestamp(),
      });

      const orderPayload: Record<string, unknown> = {
        orderCode,
        userId,
        userEmail,
        userName: userName.slice(0, 80),
        panelId: p.id || panel.id,
        panelName: p.name.slice(0, 100),
        panelLogo: (p.logoUrl || '').slice(0, 150000),
        durationId: pr.durationId,
        durationLabel: pr.durationLabel,
        durationHours: pr.durationHours,
        price: pr.price,
        status: 'processing',
        refunded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      tx.set(orderRef, orderPayload);

      tx.set(txRef, {
        userId,
        type: 'purchase',
        amount: -pr.price,
        balanceAfter: newBalance,
        referenceId: orderRef.id,
        description: `Order ${orderCode} — ${p.name} (${pr.durationLabel})`,
        createdAt: serverTimestamp(),
      });

      tx.set(notifRef, {
        userId,
        type: 'order',
        title: 'Order Placed Successfully',
        message: `${orderCode}: Payment of ৳${pr.price} verified for ${p.name} (${pr.durationLabel}). Preparing your license key.`,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    });

    return { orderId: orderRef.id, orderCode };
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Missing or insufficient permissions')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `orders/${orderRef.id}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Atomic Key Fulfillment (Guarantees Single-Use, Zero Duplicate Delivery)
// ---------------------------------------------------------------------------
export async function deliverKeyForOrder(orderId: string): Promise<{ success: boolean; keyValue?: string; outOfStock?: boolean }> {
  try {
    const orderSnapInitial = await getDoc(doc(db, 'orders', orderId));
    if (!orderSnapInitial.exists()) throw new Error('Order not found.');
    const orderInitial = orderSnapInitial.data() as OrderRecord;

    if (orderInitial.status === 'completed' && orderInitial.deliveredKeyValue) {
      return { success: true, keyValue: orderInitial.deliveredKeyValue };
    }

    // Find candidate available keys (Admin permission)
    const candidateSnap = await getDocs(
      query(
        collection(db, 'licenseKeys'),
        where('panelId', '==', orderInitial.panelId),
        where('durationId', '==', orderInitial.durationId),
        where('status', '==', 'available'),
        limit(1),
      ),
    );

    if (candidateSnap.empty) {
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'out_of_stock',
        recoveryNote: 'No available key in vault. Restock keys to retry delivery, or refund to customer wallet.',
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(collection(db, 'notifications')), {
        userId: orderInitial.userId,
        type: 'order',
        title: 'Order Awaiting Stock',
        message: `${orderInitial.orderCode} is waiting for fresh key stock. Admin will deliver shortly or issue a full wallet refund.`,
        isRead: false,
        createdAt: serverTimestamp(),
      });
      return { success: false, outOfStock: true };
    }

    const keyDocRef = candidateSnap.docs[0].ref;
    const deliveredKeyId = keyDocRef.id;
    let deliveredValue = '';

    await runTransaction(db, async (tx) => {
      const orderRef = doc(db, 'orders', orderId);
      const pricingRef = doc(db, 'panels', orderInitial.panelId, 'pricing', orderInitial.durationId);

      const [orderSnap, keySnap, pricingSnap] = await Promise.all([
        tx.get(orderRef),
        tx.get(keyDocRef),
        tx.get(pricingRef),
      ]);

      if (!orderSnap.exists()) throw new Error('Order disappeared.');
      const o = orderSnap.data() as OrderRecord;
      if (o.status === 'completed') {
        deliveredValue = o.deliveredKeyValue || '';
        return;
      }
      if (!keySnap.exists() || keySnap.data().status !== 'available') {
        throw new Error('Selected key was already claimed by another order. Please retry.');
      }

      const keyData = keySnap.data() as LicenseKeyRecord;
      deliveredValue = keyData.keyValue;

      const expiryMs = Date.now() + Number(o.durationHours) * 60 * 60 * 1000;
      const expiryTs = Timestamp.fromDate(new Date(expiryMs));

      tx.update(keyDocRef, {
        status: 'sold',
        soldToUid: o.userId,
        soldToEmail: o.userEmail,
        orderId,
        soldAt: serverTimestamp(),
      });

      tx.update(orderRef, {
        status: 'completed',
        deliveredKeyId,
        deliveredKeyValue: deliveredValue,
        expiryDate: expiryTs,
        recoveryNote: '',
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'userKeys', deliveredKeyId), {
        userId: o.userId,
        orderId,
        orderCode: o.orderCode,
        panelId: o.panelId,
        panelName: o.panelName,
        panelLogo: o.panelLogo || '',
        durationId: o.durationId,
        durationLabel: o.durationLabel,
        durationHours: o.durationHours,
        licenseKey: deliveredValue,
        purchasedAt: serverTimestamp(),
        expiresAt: expiryTs,
        revoked: false,
      });

      if (pricingSnap.exists()) {
        const pr = pricingSnap.data() as PanelPricing;
        tx.update(pricingRef, {
          availableStock: Math.max(0, Number(pr.availableStock || 0) - 1),
          soldStock: Number(pr.soldStock || 0) + 1,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(doc(collection(db, 'notifications')), {
        userId: o.userId,
        type: 'key',
        title: 'License Key Delivered',
        message: `${o.orderCode}: Your ${o.panelName} (${o.durationLabel}) key is ready in My Keys.`,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    });

    await recalcPanelAggregates(orderInitial.panelId);
    return { success: true, keyValue: deliveredValue };
  } catch (err) {
    if (err instanceof Error && err.message.includes('already claimed')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function refundOrderToWallet(orderId: string, reason = 'Order refunded by Admin'): Promise<void> {
  try {
    await runTransaction(db, async (tx) => {
      const orderRef = doc(db, 'orders', orderId);
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) throw new Error('Order not found.');
      const o = orderSnap.data() as OrderRecord;
      if (o.refunded) throw new Error('This order has already been refunded.');

      const refundTxRef = doc(db, 'walletTransactions', `refund_${orderId}`);
      const refundTxSnap = await tx.get(refundTxRef);
      if (refundTxSnap.exists()) {
        throw new Error('This order has already been refunded.');
      }

      const userRef = doc(db, 'users', o.userId);
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) throw new Error('Customer profile not found.');
      const u = userSnap.data() as UserProfile;

      const newBalance = Number((Number(u.walletBalance || 0) + Number(o.price)).toFixed(2));
      tx.update(userRef, {
        walletBalance: newBalance,
        updatedAt: serverTimestamp(),
      });

      tx.update(orderRef, {
        status: 'cancelled',
        refunded: true,
        recoveryNote: reason.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });

      if (o.deliveredKeyId) {
        const ukRef = doc(db, 'userKeys', o.deliveredKeyId);
        const ukSnap = await tx.get(ukRef);
        if (ukSnap.exists()) {
          tx.update(ukRef, { revoked: true });
        }
      }

      tx.set(refundTxRef, {
        userId: o.userId,
        type: 'refund',
        amount: Number(o.price),
        balanceAfter: newBalance,
        referenceId: orderId,
        description: `Refund for ${o.orderCode}: ${reason.slice(0, 120)}`,
        createdAt: serverTimestamp(),
      });

      tx.set(doc(collection(db, 'notifications')), {
        userId: o.userId,
        type: 'payment',
        title: 'Order Refunded',
        message: `৳${o.price} has been refunded to your wallet for order ${o.orderCode}.`,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('already been refunded')) throw err;
    handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus, recoveryNote = ''): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      recoveryNote: recoveryNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

// ---------------------------------------------------------------------------
// Fund Requests (bKash, Nagad, Rocket, Upay Verification)
// ---------------------------------------------------------------------------
export async function submitFundRequest(params: {
  userId: string;
  userName: string;
  userEmail: string;
  method: PaymentMethod;
  amount: number;
  senderNumber: string;
  transactionId: string;
  note?: string;
}): Promise<string> {
  const normalizedTrx = params.transactionId.trim().toUpperCase().slice(0, 80);
  const ref = doc(collection(db, 'fundRequests'));
  try {
    // Prevent duplicate TrxID submission by the same customer
    const dupSnap = await getDocs(
      query(
        collection(db, 'fundRequests'),
        where('userId', '==', params.userId),
        where('transactionId', '==', normalizedTrx),
        limit(5),
      ),
    );
    const hasActiveDup = dupSnap.docs.some((d) => {
      const st = d.data().status;
      return st === 'pending' || st === 'approved';
    });
    if (hasActiveDup) {
      throw new Error(`Transaction ID ${normalizedTrx} has already been submitted.`);
    }

    await setDoc(ref, {
      userId: params.userId,
      userName: params.userName.slice(0, 80),
      userEmail: params.userEmail.slice(0, 120),
      methodId: params.method.id,
      methodName: params.method.name,
      amount: Math.max(1, Number(params.amount)),
      senderNumber: params.senderNumber.trim().slice(0, 30),
      transactionId: normalizedTrx,
      note: (params.note || '').trim().slice(0, 240),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    if (err instanceof Error && err.message.includes('already been submitted')) throw err;
    handleFirestoreError(err, OperationType.CREATE, `fundRequests/${ref.id}`);
  }
}

export async function reviewFundRequest(
  requestId: string,
  decision: 'approved' | 'rejected',
  adminUid: string,
  adminNote = '',
): Promise<void> {
  try {
    await runTransaction(db, async (tx) => {
      const reqRef = doc(db, 'fundRequests', requestId);
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) throw new Error('Fund request not found.');
      const fr = reqSnap.data() as FundRequestRecord;
      if (fr.status !== 'pending') {
        throw new Error('This fund request has already been reviewed.');
      }

      const depositTxRef = doc(db, 'walletTransactions', `deposit_${requestId}`);
      const depositTxSnap =
        decision === 'approved' ? await tx.get(depositTxRef) : null;
      if (depositTxSnap?.exists()) {
        throw new Error('This fund request has already been credited.');
      }

      const userRef = doc(db, 'users', fr.userId);
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) throw new Error('User profile not found.');
      const u = userSnap.data() as UserProfile;

      tx.update(reqRef, {
        status: decision,
        adminNote: adminNote.trim().slice(0, 240),
        reviewedBy: adminUid,
        updatedAt: serverTimestamp(),
      });

      if (decision === 'approved') {
        const newBalance = Number((Number(u.walletBalance || 0) + Number(fr.amount)).toFixed(2));
        tx.update(userRef, {
          walletBalance: newBalance,
          updatedAt: serverTimestamp(),
        });

        tx.set(depositTxRef, {
          userId: fr.userId,
          type: 'deposit',
          amount: Number(fr.amount),
          balanceAfter: newBalance,
          referenceId: requestId,
          description: `${fr.methodName} deposit verified (TrxID: ${fr.transactionId})`,
          createdAt: serverTimestamp(),
        });

        tx.set(doc(collection(db, 'notifications')), {
          userId: fr.userId,
          type: 'payment',
          title: 'Wallet Fund Approved',
          message: `৳${fr.amount} via ${fr.methodName} (TrxID: ${fr.transactionId}) has been added to your wallet.`,
          isRead: false,
          createdAt: serverTimestamp(),
        });
      } else {
        tx.set(doc(collection(db, 'notifications')), {
          userId: fr.userId,
          type: 'payment',
          title: 'Fund Request Rejected',
          message: `Your ${fr.methodName} deposit of ৳${fr.amount} (TrxID: ${fr.transactionId}) was rejected.${adminNote ? ` Reason: ${adminNote}` : ''}`,
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('already been reviewed') ||
        err.message.includes('already been credited'))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `fundRequests/${requestId}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Manual Wallet Adjustment & Customer Block Control
// ---------------------------------------------------------------------------
export async function adjustUserWallet(
  userId: string,
  type: Extract<WalletTxType, 'admin_credit' | 'admin_debit'>,
  amount: number,
  description: string,
): Promise<void> {
  const safeAmt = Math.abs(Number(amount || 0));
  if (safeAmt <= 0) throw new Error('Enter a valid amount greater than 0.');
  try {
    await runTransaction(db, async (tx) => {
      const userRef = doc(db, 'users', userId);
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) throw new Error('User not found.');
      const u = userSnap.data() as UserProfile;
      const delta = type === 'admin_credit' ? safeAmt : -safeAmt;
      const newBalance = Math.max(0, Number((Number(u.walletBalance || 0) + delta).toFixed(2)));

      tx.update(userRef, {
        walletBalance: newBalance,
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(collection(db, 'walletTransactions')), {
        userId,
        type,
        amount: delta,
        balanceAfter: newBalance,
        description: description.trim().slice(0, 240) || (type === 'admin_credit' ? 'Manual Admin Credit' : 'Manual Admin Debit'),
        createdAt: serverTimestamp(),
      });

      tx.set(doc(collection(db, 'notifications')), {
        userId,
        type: 'payment',
        title: type === 'admin_credit' ? 'Wallet Credited' : 'Wallet Adjusted',
        message: `${type === 'admin_credit' ? '+' : '-'}৳${safeAmt} — ${description || 'Updated by Admin'}.`,
        isRead: false,
        createdAt: serverTimestamp(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
  }
}

export async function toggleUserBlocked(userId: string, isBlocked: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userId), {
      isBlocked,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}

// ---------------------------------------------------------------------------
// Profile & Notifications & Announcements
// ---------------------------------------------------------------------------
export async function updateOwnProfile(
  uid: string,
  displayName: string,
  phone: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: displayName.trim().slice(0, 80) || 'Customer',
      phone: phone.trim().slice(0, 30),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
  }
}

export async function markAllNotificationsRead(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const batch = writeBatch(db);
    ids.slice(0, 100).forEach((id) => {
      batch.update(doc(db, 'notifications', id), { isRead: true });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'notifications');
  }
}

export async function deleteNotification(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notifications', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `notifications/${id}`);
  }
}

export async function createAnnouncement(data: {
  type: AnnouncementType;
  title: string;
  message: string;
  isActive: boolean;
}): Promise<void> {
  const ref = doc(collection(db, 'announcements'));
  try {
    await setDoc(ref, {
      type: data.type,
      title: data.title.trim().slice(0, 100),
      message: data.message.trim().slice(0, 400),
      isActive: Boolean(data.isActive),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `announcements/${ref.id}`);
  }
}

export async function deleteAnnouncement(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`);
  }
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(500)));
    return snap.docs
      .map((d) => ({ ...(d.data() as UserProfile), uid: d.id }))
      .sort((a, b) => sortMsDesc(b.createdAt) - sortMsDesc(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function fetchAllOrdersForAdmin(): Promise<OrderRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders'), limit(500)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
      .sort((a, b) => sortMsDesc(b.createdAt) - sortMsDesc(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function fetchAllFundRequestsForAdmin(): Promise<FundRequestRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'fundRequests'), limit(500)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<FundRequestRecord, 'id'>) }))
      .sort((a, b) => sortMsDesc(b.createdAt) - sortMsDesc(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'fundRequests');
  }
}

export async function fetchAllWalletTransactionsForAdmin(): Promise<WalletTransactionRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'walletTransactions'), limit(500)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<WalletTransactionRecord, 'id'>) }))
      .sort((a, b) => sortMsDesc(b.createdAt) - sortMsDesc(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'walletTransactions');
  }
}

export async function fetchAllUserKeysForAdmin(): Promise<UserKeyRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'userKeys'), limit(500)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<UserKeyRecord, 'id'>) }))
      .sort((a, b) => sortMsDesc(b.purchasedAt) - sortMsDesc(a.purchasedAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'userKeys');
  }
}

export async function fetchAllAnnouncements(): Promise<AnnouncementRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'announcements');
  }
}

export async function fetchAllCategories(): Promise<Category[]> {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), limit(100)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'categories');
  }
}
