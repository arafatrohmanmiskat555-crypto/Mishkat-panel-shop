import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  Bell,
  ChevronLeft,
  Home,
  KeyRound,
  LayoutDashboard,
  Package,
  Plus,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { auth, db, testConnection } from './firebase';
import {
  ADMIN_EMAIL,
  type AnnouncementRecord,
  type AppTab,
  type Category,
  DEFAULT_STOREFRONT_SETTINGS,
  type DurationTemplate,
  type FundRequestRecord,
  type NotificationRecord,
  type OrderRecord,
  type Panel,
  type PaymentMethod,
  type StorefrontSettings,
  type UserKeyRecord,
  type UserProfile,
  type WalletTransactionRecord,
} from './types';
import {
  deliverKeyForOrder,
  markAllNotificationsRead,
  markNotificationRead,
  deleteNotification,
} from './services/shopService';
import { extractFriendlyError, formatBDT, safeId, toDate } from './utils/format';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer, type ToastItem } from './components/Toast';
import { ImageWithFallback } from './components/ImageWithFallback';
import { AuthModal } from './components/AuthModal';
import { PurchaseModal } from './components/PurchaseModal';
import { FileSetupModal } from './components/FileSetupModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { WelcomeModal } from './components/WelcomeModal';
import { UpdatePromptModal } from './components/UpdatePromptModal';
import { checkForAppUpdate, type RemoteVersionInfo } from './utils/appVersion';
import { configureNativeChrome, signOutNativeSafe } from './utils/nativeAuth';
import { HomeView } from './views/HomeView';
import { OrdersView } from './views/OrdersView';
import { WalletView } from './views/WalletView';
import { MyKeysView } from './views/MyKeysView';
import { AccountView } from './views/AccountView';
import { AdminDashboardView } from './views/AdminDashboardView';

function sortTimeMs(value: unknown): number {
  const dt = toDate(value);
  return dt ? dt.getTime() : Number.MAX_SAFE_INTEGER;
}

function buildFallbackProfile(user: User, pending?: { phone?: string; displayName?: string } | null): UserProfile {
  return {
    uid: user.uid,
    displayName: (
      pending?.displayName ||
      user.displayName ||
      user.email?.split('@')[0] ||
      'Customer'
    ).slice(0, 80),
    email: (user.email || '').slice(0, 120),
    phone: (pending?.phone || '').slice(0, 30),
    photoURL: (user.photoURL || '').slice(0, 500),
    walletBalance: 0,
    totalSpent: 0,
    ordersCount: 0,
    isBlocked: false,
  };
}

function MainApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileSyncError, setProfileSyncError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Storefront data
  const [settings, setSettings] = useState<StorefrontSettings>(DEFAULT_STOREFRONT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [durations, setDurations] = useState<DurationTemplate[]>([]);
  const [panels, setPanels] = useState<Panel[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);

  // User-scoped data
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [myKeys, setMyKeys] = useState<UserKeyRecord[]>([]);
  const [fundRequests, setFundRequests] = useState<FundRequestRecord[]>([]);
  const [transactions, setTransactions] = useState<WalletTransactionRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  // Modals & UI feedback — Welcome popup opens every time user enters the app
  const [welcomeOpen, setWelcomeOpen] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [selectedPanel, setSelectedPanel] = useState<Panel | null>(null);
  const [setupPanel, setSetupPanel] = useState<Panel | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [updateInfo, setUpdateInfo] = useState<RemoteVersionInfo | null>(null);
  const [swUpdateReady, setSwUpdateReady] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);

  const handleCloseWelcome = useCallback(() => {
    setWelcomeOpen(false);
  }, []);

  const pendingRegRef = useRef<{ phone: string; displayName: string } | null>(null);
  const deliveringIdsRef = useRef<Set<string>>(new Set());

  const pushToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = safeId('t');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const handleSupportClick = useCallback(
    (label: string, url?: string) => {
      const clean = (url || settings.supportLink || '').trim();
      if (!clean) {
        pushToast(
          'info',
          `${label} link is not set yet. Admin can add it under Admin Panel → Shop.`,
        );
        return;
      }
      window.open(clean, '_blank', 'noopener,noreferrer');
    },
    [settings.supportLink, pushToast],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Track navigation state for Android hardware/gesture Back & browser Back interception
  const tabHistoryRef = useRef<AppTab[]>([]);
  const prevTabRef = useRef<AppTab>('home');
  const handlingPopRef = useRef(false);
  const allowExitRef = useRef(false);
  const lastBackExitAttemptRef = useRef(0);
  const navStateRef = useRef({
    activeTab,
    welcomeOpen,
    authOpen,
    notifOpen,
    selectedPanel,
    setupPanel,
    updateModalOpen,
    forceReload: Boolean(updateInfo?.forceReload),
  });

  useEffect(() => {
    navStateRef.current = {
      activeTab,
      welcomeOpen,
      authOpen,
      notifOpen,
      selectedPanel,
      setupPanel,
      updateModalOpen,
      forceReload: Boolean(updateInfo?.forceReload),
    };
  }, [
    activeTab,
    welcomeOpen,
    authOpen,
    notifOpen,
    selectedPanel,
    setupPanel,
    updateModalOpen,
    updateInfo?.forceReload,
  ]);

  // Push history entries when user moves forward across tabs
  useEffect(() => {
    if (prevTabRef.current === activeTab) return;
    if (handlingPopRef.current) {
      handlingPopRef.current = false;
      prevTabRef.current = activeTab;
      if (activeTab === 'home') {
        tabHistoryRef.current = [];
      }
      return;
    }

    const previous = prevTabRef.current;
    prevTabRef.current = activeTab;

    if (activeTab === 'home') {
      tabHistoryRef.current = [];
      return;
    }

    if (tabHistoryRef.current[tabHistoryRef.current.length - 1] !== previous) {
      tabHistoryRef.current = [...tabHistoryRef.current.slice(-19), previous];
    }

    try {
      window.history.pushState({ mishkatNav: 'tab', tab: activeTab }, '');
    } catch {
      // Ignore History API errors on restricted webviews
    }
  }, [activeTab]);

  // Arm a history guard so Android APK Back button never exits directly
  useEffect(() => {
    try {
      const currentState = window.history.state as { mishkatNav?: string } | null;
      if (!currentState?.mishkatNav) {
        window.history.replaceState({ mishkatNav: 'exit-guard' }, '');
        window.history.pushState({ mishkatNav: 'root' }, '');
      }
    } catch {
      // Ignore History API errors
    }

    const onPopState = (event: PopStateEvent) => {
      if (allowExitRef.current) return;

      const s = navStateRef.current;
      const stateTag = (event.state as { mishkatNav?: string } | null)?.mishkatNav;

      // 1. Always close the top-most open popup/modal before changing tabs
      let closedModal = false;
      if (s.authOpen) {
        setAuthOpen(false);
        closedModal = true;
      } else if (s.selectedPanel) {
        setSelectedPanel(null);
        closedModal = true;
      } else if (s.setupPanel) {
        setSetupPanel(null);
        closedModal = true;
      } else if (s.notifOpen) {
        setNotifOpen(false);
        closedModal = true;
      } else if (s.welcomeOpen) {
        setWelcomeOpen(false);
        closedModal = true;
      } else if (s.updateModalOpen && !s.forceReload) {
        setUpdateModalOpen(false);
        closedModal = true;
      }

      if (closedModal) {
        try {
          window.history.pushState(
            s.activeTab === 'home'
              ? { mishkatNav: 'root' }
              : { mishkatNav: 'tab', tab: s.activeTab },
            '',
          );
        } catch {
          // Ignore
        }
        return;
      }

      // 2. Step back through previous tabs down to Home instead of exiting
      if (s.activeTab !== 'home') {
        const nextHistory = [...tabHistoryRef.current];
        let prevTab = nextHistory.pop() || 'home';
        while (prevTab === s.activeTab && nextHistory.length > 0) {
          prevTab = nextHistory.pop() || 'home';
        }
        if (prevTab === s.activeTab) prevTab = 'home';
        tabHistoryRef.current = prevTab === 'home' ? [] : nextHistory;
        handlingPopRef.current = true;
        setActiveTab(prevTab);

        if (!stateTag || stateTag === 'exit-guard') {
          try {
            window.history.pushState({ mishkatNav: 'root' }, '');
          } catch {
            // Ignore
          }
        }
        return;
      }

      // 3. On Home with no modals: require pressing Back twice within 2 seconds to exit
      const now = Date.now();
      if (now - lastBackExitAttemptRef.current < 2000) {
        allowExitRef.current = true;
        window.history.back();
        return;
      }

      lastBackExitAttemptRef.current = now;
      try {
        window.history.pushState({ mishkatNav: 'root' }, '');
      } catch {
        // Ignore
      }
      pushToast('info', 'App থেকে বের হতে আবার Back চাপুন');
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [pushToast]);

  // 1. Validate Firestore connection, configure native APK chrome & check for live updates
  useEffect(() => {
    testConnection();
    configureNativeChrome();

    let cancelled = false;
    const runVersionCheck = async () => {
      const info = await checkForAppUpdate();
      if (!cancelled && info) {
        setUpdateInfo(info);
        setUpdateModalOpen(true);
      }
    };

    runVersionCheck();

    const interval = window.setInterval(runVersionCheck, 10 * 60 * 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        runVersionCheck();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Also listen for PWA Service Worker waiting updates
    let swCleanup: (() => void) | undefined;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (!reg || cancelled) return;
          if (reg.waiting) {
            setSwUpdateReady(true);
            setUpdateModalOpen(true);
          }
          const handleUpdateFound = () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setSwUpdateReady(true);
                setUpdateModalOpen(true);
              }
            });
          };
          reg.addEventListener('updatefound', handleUpdateFound);
          swCleanup = () => reg.removeEventListener('updatefound', handleUpdateFound);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      swCleanup?.();
    };
  }, []);

  const handleManualUpdateCheck = useCallback(async () => {
    const info = await checkForAppUpdate();
    if (info) {
      setUpdateInfo(info);
      setUpdateModalOpen(true);
      return;
    }
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
        if (reg?.waiting) {
          setSwUpdateReady(true);
          setUpdateModalOpen(true);
          return;
        }
      } catch {
        // Ignore SW errors
      }
    }
    pushToast('success', 'You are on the latest version!');
  }, [pushToast]);

  // 2. Track Firebase Auth readiness & Admin status
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (user) {
        setUserProfile((prev) =>
          prev && prev.uid === user.uid
            ? {
                ...prev,
                email: prev.email || user.email || '',
                displayName: prev.displayName || user.displayName || user.email?.split('@')[0] || 'Customer',
                photoURL: prev.photoURL || user.photoURL || '',
              }
            : buildFallbackProfile(user, pendingRegRef.current),
        );
      } else {
        setUserProfile(null);
        setProfileSyncError(null);
      }
      if (user && user.emailVerified) {
        let adminFlag = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
        if (!adminFlag) {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', user.uid));
            adminFlag = adminDoc.exists();
          } catch {
            adminFlag = false;
          }
        }
        setIsAdmin(adminFlag);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // 3. Public Storefront Listeners
  useEffect(() => {
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'storefront'),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data() as Partial<StorefrontSettings>;
            setSettings({
              shopName: d.shopName || DEFAULT_STOREFRONT_SETTINGS.shopName,
              tagline: d.tagline || DEFAULT_STOREFRONT_SETTINGS.tagline,
              logoUrl: d.logoUrl || DEFAULT_STOREFRONT_SETTINGS.logoUrl,
              bannerUrl: d.bannerUrl || DEFAULT_STOREFRONT_SETTINGS.bannerUrl,
              noticeBoard: d.noticeBoard ?? DEFAULT_STOREFRONT_SETTINGS.noticeBoard,
              noticeEnabled: d.noticeEnabled !== false,
              supportLabel: d.supportLabel || DEFAULT_STOREFRONT_SETTINGS.supportLabel,
              supportLink: d.supportLink || '',
              telegramSupportUrl: d.telegramSupportUrl || '',
              telegramGroupUrl: d.telegramGroupUrl || '',
              whatsappSupportUrl: d.whatsappSupportUrl || '',
              autoDeliverEnabled: d.autoDeliverEnabled !== false,
            });
          }
        },
        (err) => console.error('Settings listener error:', err),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'categories'), limit(100)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setCategories(items);
        },
        (err) => console.error('Categories listener error:', err),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'durationTemplates'), limit(50)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<DurationTemplate, 'id'>) }))
            .sort((a, b) => a.sortOrder - b.sortOrder || a.durationHours - b.durationHours);
          setDurations(items);
        },
        (err) => console.error('Durations listener error:', err),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'panels'), limit(100)),
        (snap) => {
          const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Panel, 'id'>) }));
          setPanels(items);
        },
        (err) => {
          console.error('Panels listener error:', err);
          pushToast('error', `Products load error: ${extractFriendlyError(err)}`);
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'paymentMethods'), limit(20)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentMethod, 'id'>) }))
            .sort((a, b) => a.sortOrder - b.sortOrder);
          setPaymentMethods(items);
        },
        (err) => console.error('PaymentMethods listener error:', err),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(20)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementRecord, 'id'>) }))
            .filter((a) => a.isActive);
          setAnnouncements(items);
        },
        (err) => console.error('Announcements listener error:', err),
      ),
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, []);

  // 4. Sync / Auto-Create User Profile & Private Listeners
  const uid = fbUser?.uid || null;
  const emailVerified = Boolean(fbUser?.emailVerified);

  useEffect(() => {
    if (!authReady || !uid || !fbUser) {
      setUserProfile(null);
      setProfileSyncError(null);
      setOrders([]);
      setMyKeys([]);
      setFundRequests([]);
      setTransactions([]);
      setNotifications([]);
      return;
    }

    // Ensure the Account, Header, Orders, Keys & Wallet views immediately show
    // the signed-in Gmail account even while Firestore loads or if rules aren't deployed yet.
    setUserProfile((prev) =>
      prev && prev.uid === uid
        ? prev
        : buildFallbackProfile(fbUser, pendingRegRef.current),
    );

    const userDocRef = doc(db, 'users', uid);

    const ensureProfile = async () => {
      try {
        const snap = await getDoc(userDocRef);
        if (!snap.exists() && fbUser.emailVerified) {
          const pending = pendingRegRef.current;
          pendingRegRef.current = null;
          await setDoc(userDocRef, {
            uid,
            displayName: (pending?.displayName || fbUser.displayName || fbUser.email?.split('@')[0] || 'Customer').slice(0, 80),
            email: (fbUser.email || '').slice(0, 120),
            phone: (pending?.phone || '').slice(0, 30),
            photoURL: (fbUser.photoURL || '').slice(0, 500),
            walletBalance: 0,
            totalSpent: 0,
            ordersCount: 0,
            isBlocked: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfileSyncError(null);
        } else if (snap.exists()) {
          setProfileSyncError(null);
        }
      } catch (err) {
        const friendly = extractFriendlyError(err);
        console.error('ensureProfile error:', err);
        setProfileSyncError(friendly);
      }
    };

    ensureProfile();

    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        userDocRef,
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setUserProfile({
              ...data,
              uid: snap.id,
              photoURL: data.photoURL || fbUser.photoURL || '',
            });
            setProfileSyncError(null);
          }
        },
        (err) => {
          const friendly = extractFriendlyError(err);
          console.error('User profile listener error:', err);
          setProfileSyncError(friendly);
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'orders'), where('userId', '==', uid), limit(100)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))
            .sort((a, b) => sortTimeMs(b.createdAt) - sortTimeMs(a.createdAt));
          setOrders(items);
        },
        (err) => {
          console.error('Orders listener error:', err);
          if (fbUser.emailVerified) {
            pushToast('error', `Orders sync error: ${extractFriendlyError(err)}`);
          }
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userKeys'), where('userId', '==', uid), limit(100)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<UserKeyRecord, 'id'>) }))
            .sort((a, b) => sortTimeMs(b.purchasedAt) - sortTimeMs(a.purchasedAt));
          setMyKeys(items);
        },
        (err) => {
          console.error('MyKeys listener error:', err);
          if (fbUser.emailVerified) {
            pushToast('error', `Keys sync error: ${extractFriendlyError(err)}`);
          }
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'fundRequests'), where('userId', '==', uid), limit(100)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<FundRequestRecord, 'id'>) }))
            .sort((a, b) => sortTimeMs(b.createdAt) - sortTimeMs(a.createdAt));
          setFundRequests(items);
        },
        (err) => {
          console.error('FundRequests listener error:', err);
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'walletTransactions'), where('userId', '==', uid), limit(100)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<WalletTransactionRecord, 'id'>),
            }))
            .sort((a, b) => sortTimeMs(b.createdAt) - sortTimeMs(a.createdAt));
          setTransactions(items);
        },
        (err) => {
          console.error('WalletTransactions listener error:', err);
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('userId', '==', uid), limit(60)),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationRecord, 'id'>) }))
            .sort((a, b) => sortTimeMs(b.createdAt) - sortTimeMs(a.createdAt));
          setNotifications(items);
        },
        (err) => {
          console.error('Notifications listener error:', err);
        },
      ),
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, uid, emailVerified, fbUser, pushToast]);

  // 5. Real-Time Admin Auto-Delivery Listener
  useEffect(() => {
    if (!authReady || !isAdmin || settings.autoDeliverEnabled === false) return;

    const q = query(
      collection(db, 'orders'),
      where('status', '==', 'processing'),
      limit(20),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        snap.docs.forEach((d) => {
          if (deliveringIdsRef.current.has(d.id)) return;
          deliveringIdsRef.current.add(d.id);
          deliverKeyForOrder(d.id)
            .catch((err) => console.error('Auto-deliver failed:', err))
            .finally(() => {
              deliveringIdsRef.current.delete(d.id);
            });
        });
      },
      (err) => console.error('Auto-deliver watcher error:', err),
    );
    return unsub;
  }, [authReady, isAdmin, settings.autoDeliverEnabled]);

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const updated = auth.currentUser;
    setFbUser(updated);
    if (updated.emailVerified) {
      pushToast('success', 'Email verified! Your account is now fully active.');
    } else {
      pushToast('info', 'Email is not verified yet. Please click the link sent to your inbox.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutNativeSafe();
      await signOut(auth);
      setActiveTab('home');
      pushToast('info', 'Signed out securely.');
    } catch (err) {
      pushToast('error', extractFriendlyError(err));
    }
  };

  const unreadNotifs = notifications.filter((n) => !n.isRead).length;
  const userInitial = (userProfile?.displayName || fbUser?.email || 'U')
    .trim()
    .charAt(0)
    .toUpperCase();

  const shopWords = (settings.shopName || 'MISHKAT PANEL SHOP').trim().split(/\s+/);
  const firstShopWord = shopWords[0] || 'MISHKAT';
  const restShopWords = shopWords.slice(1).join(' ') || 'PANEL SHOP';
  const showBackButton = activeTab === 'orders' || activeTab === 'wallet' || activeTab === 'account';

  const navItems: { id: AppTab; label: string; mobileLabel: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', mobileLabel: 'Home', icon: Home },
    { id: 'orders', label: 'My Orders', mobileLabel: 'My Order', icon: Package },
    { id: 'wallet', label: 'Add Fund', mobileLabel: 'Add Fund', icon: Plus },
    { id: 'keys', label: 'My Keys', mobileLabel: 'My Keys', icon: KeyRound },
    { id: 'account', label: 'Account', mobileLabel: 'Account', icon: UserIcon },
  ];

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-hidden bg-[#F8F9FB] text-[#0F172A] flex flex-col">
      <OfflineIndicator />
      {/* Clean White Sticky Header with Android Status Bar Safe Area */}
      <header className="sticky top-0 z-40 pt-safe bg-white border-b border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
        <div className="max-w-7xl mx-auto h-14 md:h-16 px-3 sm:px-6 flex items-center justify-between gap-2 md:gap-6">
          {/* Left: Back arrow (mobile subpages) + Shop Logo & Two-Tone Shop Name */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink">
            {showBackButton && (
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                aria-label="Back to home"
                className="lg:hidden w-8 h-8 -ml-1 rounded-full hover:bg-slate-100 text-[#0A0A0C] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" strokeWidth={2.5} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-2 min-w-0 shrink cursor-pointer focus-visible:outline-[#E50914]"
            >
              <ImageWithFallback
                src={settings.logoUrl}
                alt={settings.shopName}
                className="w-9 h-9 md:w-10 md:h-10 rounded-full object-cover border border-slate-200 shadow-sm shrink-0"
              />
              <span className="font-sans text-sm sm:text-base md:text-lg font-black tracking-tight uppercase truncate border-l border-[#E50914]/50 pl-2">
                <span className="text-[#0A0A0C]">{firstShopWord} </span>
                <span className="text-[#E50914]">{restShopWords}</span>
              </span>
            </button>
          </div>

          {/* Center: Desktop Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-semibold"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-[#E50914]' : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[21px] h-[2.5px] bg-[#E50914] rounded-full" />
                  )}
                </button>
              );
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === 'admin' ? 'text-[#E50914]' : 'text-slate-700 hover:text-[#0F172A]'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Admin
                {activeTab === 'admin' && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2.5px] bg-[#E50914] rounded-full" />
                )}
              </button>
            )}
          </nav>

          {/* Right: Bell + Crimson Wallet Pill + Profile Circle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Open notifications"
              className="relative w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-slate-50 border border-slate-200 text-[#0F172A] hover:border-[#E50914]/50 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#E50914] text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => (userProfile ? setActiveTab('wallet') : setAuthOpen(true))}
              className="h-9 sm:h-10 px-3 sm:px-4 rounded-full bg-[#E50914] hover:bg-[#C40812] text-white text-xs sm:text-sm font-bold tabular-nums inline-flex items-center gap-1.5 shadow-sm shadow-[#E50914]/25 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="font-mono">
                {userProfile ? formatBDT(userProfile.walletBalance) : '৳0'}
              </span>
            </button>

            {userProfile ? (
              <button
                type="button"
                onClick={() => setActiveTab('account')}
                aria-label="Open profile"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-sm flex items-center justify-center border-2 border-slate-200 shadow-sm shrink-0 cursor-pointer transition-colors"
              >
                {userInitial}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                aria-label="Sign in"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white flex items-center justify-center border-2 border-slate-200 shadow-sm shrink-0 cursor-pointer transition-colors"
              >
                <UserIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-3.5 sm:pt-5 pb-28 lg:pb-12">
        {activeTab === 'home' && (
          <HomeView
            settings={settings}
            categories={categories}
            panels={panels}
            isAdmin={isAdmin}
            onBuyNow={(panel) => setSelectedPanel(panel)}
            onOpenSetup={(panel) => setSetupPanel(panel)}
            onGoToAdmin={() => setActiveTab('admin')}
            onToast={pushToast}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersView
            signedIn={Boolean(userProfile)}
            orders={orders}
            onRequireAuth={() => setAuthOpen(true)}
            onGoToKeys={() => setActiveTab('keys')}
            onBrowsePanels={() => setActiveTab('home')}
            onToast={pushToast}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView
            userProfile={userProfile}
            isVerified={emailVerified}
            paymentMethods={paymentMethods}
            fundRequests={fundRequests}
            transactions={transactions}
            onRequireAuth={() => setAuthOpen(true)}
            onToast={pushToast}
          />
        )}

        {activeTab === 'keys' && (
          <MyKeysView
            signedIn={Boolean(userProfile)}
            keys={myKeys}
            orders={orders}
            onRequireAuth={() => setAuthOpen(true)}
            onBrowsePanels={() => setActiveTab('home')}
            onToast={pushToast}
          />
        )}

        {activeTab === 'account' && (
          <AccountView
            userProfile={userProfile}
            isAdmin={isAdmin}
            isVerified={emailVerified}
            profileSyncError={profileSyncError}
            onRequireAuth={() => setAuthOpen(true)}
            onSignOut={handleSignOut}
            onGoToAdmin={() => setActiveTab('admin')}
            onGoToWallet={() => setActiveTab('wallet')}
            onRefreshVerification={handleRefreshVerification}
            onCheckUpdates={handleManualUpdateCheck}
            onToast={pushToast}
          />
        )}

        {activeTab === 'admin' && isAdmin && uid && (
          <AdminDashboardView
            adminUid={uid}
            settings={settings}
            categories={categories}
            durations={durations}
            panels={panels}
            paymentMethods={paymentMethods}
            announcements={announcements}
            onBackToShop={() => setActiveTab('home')}
            onToast={pushToast}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden lg:block border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-500">
          <span>
            © {new Date().getFullYear()} {settings.shopName}. All rights reserved.
          </span>
          <div className="flex items-center gap-4">
            <span>bKash · Nagad · Rocket · Upay</span>
            {settings.supportLink ? (
              <a
                href={settings.supportLink}
                target="_blank"
                rel="noreferrer"
                className="text-slate-700 hover:text-[#E50914] transition-colors font-medium"
              >
                {settings.supportLabel || 'Support'}
              </a>
            ) : (
              <span>{settings.supportLabel || '24/7 Support'}</span>
            )}
          </div>
        </div>
      </footer>

      {/* Floating Bottom Navigation — Exact Reference Style with Elevated Center Add Fund (+) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-2.5 left-2.5 right-2.5 z-40 pb-safe pointer-events-none"
      >
        <div className="pointer-events-auto max-w-lg mx-auto bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-[26px] shadow-[0_10px_30px_rgba(15,23,42,0.14)] px-1.5 py-1.5">
          <div className="grid grid-cols-5 items-end">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const isCenter = item.id === 'wallet';

              if (isCenter) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className="flex flex-col items-center justify-center gap-1 pb-1 cursor-pointer group"
                  >
                    <span
                      className={`-mt-7 w-[52px] h-[52px] rounded-full flex items-center justify-center ring-4 ring-white shadow-lg ${
                        active
                          ? 'bg-[#C40812] text-white shadow-[#E50914]/45'
                          : 'bg-[#E50914] text-white shadow-[#E50914]/35'
                      }`}
                    >
                      <Plus className="w-6 h-6" strokeWidth={2.6} />
                    </span>
                    <span
                      className={`text-[10px] font-bold tracking-tight whitespace-nowrap ${
                        active ? 'text-[#E50914]' : 'text-[#E50914]'
                      }`}
                    >
                      {item.mobileLabel}
                    </span>
                  </button>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[48px] mx-0.5 rounded-2xl flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                    active
                      ? 'bg-rose-50 text-[#E50914]'
                      : 'text-slate-500 hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" strokeWidth={active ? 2.3 : 1.8} />
                  <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                    {item.mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Modals & Drawers */}
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        logoUrl={settings.logoUrl}
        shopName={settings.shopName}
        onToast={pushToast}
        onPhoneCaptured={(phone, displayName) => {
          pendingRegRef.current = { phone, displayName };
        }}
        onAuthSuccess={(signedInUser) => {
          setFbUser(signedInUser);
          setUserProfile((prev) =>
            prev && prev.uid === signedInUser.uid
              ? prev
              : buildFallbackProfile(signedInUser, pendingRegRef.current),
          );
          if (
            signedInUser.emailVerified &&
            signedInUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
          ) {
            setIsAdmin(true);
          }
          setAuthReady(true);
        }}
      />

      <FileSetupModal
        key={setupPanel?.id || 'closed'}
        panel={setupPanel}
        onClose={() => setSetupPanel(null)}
        onBuyNow={(panel) => setSelectedPanel(panel)}
      />

      <PurchaseModal
        panel={selectedPanel}
        onClose={() => setSelectedPanel(null)}
        userProfile={userProfile}
        isAdmin={isAdmin}
        isVerified={emailVerified}
        onRequireAuth={() => setAuthOpen(true)}
        onGoToWallet={() => setActiveTab('wallet')}
        onGoToKeys={() => setActiveTab('keys')}
        onGoToOrders={() => setActiveTab('orders')}
        onToast={pushToast}
      />

      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        announcements={announcements}
        onMarkRead={(id) => markNotificationRead(id).catch(() => {})}
        onMarkAllRead={() =>
          markAllNotificationsRead(notifications.filter((n) => !n.isRead).map((n) => n.id)).catch(
            () => {},
          )
        }
        onDelete={(id) => deleteNotification(id).catch(() => {})}
      />

      <WelcomeModal
        open={welcomeOpen}
        settings={settings}
        onClose={handleCloseWelcome}
        onSupportClick={handleSupportClick}
      />

      <UpdatePromptModal
        open={updateModalOpen}
        updateInfo={updateInfo}
        swUpdateReady={swUpdateReady}
        onLater={() => setUpdateModalOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
