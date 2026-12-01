import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './lib/supabase';
import GoalsPage from './GoalsPage';

import {
  siYoutube,
  siInstagram,
  siTiktok,
  siFacebook,
  siTwitch,
  siSnapchat,
} from 'simple-icons';

import {
  LayoutDashboard,
  BarChart3,
  CalendarDays,
  FileText,
  Radio,
  Sparkles,
  Settings,
  Bell,
  Plus,
  ChevronRight,
  Users,
  Eye,
  EyeOff,
  Trash2,
  Clock,
  Video,
  Send,
  Save,
  Search,
  X,
  CheckCircle2,
  CalendarPlus,
  MonitorPlay,
  Moon,
  Sun,
  RefreshCw,
  ThumbsUp,
  MessageCircle,
  Share2,
  DollarSign,
  Smartphone,
  Monitor,
  Tablet,
  Play,
  Target,
  Wallet,
  TrendingUp,
  TrendingDown,
  Receipt,
  PiggyBank,
  BriefcaseBusiness,
  FolderPlus,
  ArrowUpRight,
  ArrowDownRight,
  UserPlus,
  Mail,
  FolderKanban,
  ShieldCheck,
  Crown,
  Building2,
  CircleUserRound,
} from 'lucide-react';

const platforms = [
  { name: 'YouTube', icon: siYoutube, color: '#FF0033' },
  { name: 'Instagram', icon: siInstagram, color: '#E4405F' },
  { name: 'TikTok', icon: siTiktok, color: '#FFFFFF' },
  { name: 'Facebook', icon: siFacebook, color: '#1877F2' },
  { name: 'Twitch', icon: siTwitch, color: '#9146FF' },
  { name: 'Snapchat', icon: siSnapchat, color: '#FFFC00' },
];

const platformIntegrations = {
  YouTube: {
    enabled: true,
    startFunction: 'youtube-oauth-start',
    disconnectFunction: 'youtube-oauth-disconnect',
  },
  Instagram: {
    enabled: false,
    startFunction: null,
    disconnectFunction: null,
  },
  TikTok: {
    enabled: false,
    startFunction: null,
    disconnectFunction: null,
  },
  Facebook: {
    enabled: false,
    startFunction: null,
    disconnectFunction: null,
  },
  Twitch: {
    enabled: false,
    startFunction: null,
    disconnectFunction: null,
  },
  Snapchat: {
    enabled: false,
    startFunction: null,
    disconnectFunction: null,
  },
};

const postFormats = {
  YouTube: ['Vídeo', 'Short', 'Live'],
  Instagram: ['Publicação', 'Reels', 'Story', 'Live'],
  TikTok: ['Vídeo', 'Story', 'Live'],
  Facebook: ['Publicação', 'Reels', 'Story', 'Live'],
  Twitch: ['Live', 'Vídeo'],
  Snapchat: ['Story', 'Spotlight'],
};

const navigation = [
  { name: 'Visão geral', icon: LayoutDashboard },
  { name: 'Minhas plataformas', icon: Users },
  { name: 'Publicações', icon: FileText },
  { name: 'Calendário', icon: CalendarDays },
  { name: 'Agendamentos', icon: Clock },
  { name: 'Analytics', icon: BarChart3 },
  { name: 'Metas', icon: Target },
  { name: 'Financeiro', icon: Wallet, ownerOnly: true },
  { name: 'Gerenciador de equipe', icon: Users },
  { name: 'Central de Produção', icon: LayoutDashboard },
  { name: 'Central de lives', icon: Radio },
  { name: 'Vico AI', icon: Sparkles },
  { name: 'Configurações', icon: Settings },
];

const today = new Date();

const dateInput = (date) => {
  const d = new Date(date);

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
};

function App() {
  const [activePage, setActivePage] = useState('Visão geral');
  const [authUserId, setAuthUserId] = useState('');
  const isFinanceOwner = authUserId === '65d9a126-bccd-4c9b-ab39-1f6cf381d1f5';
  useEffect(() => {
    let mounted = true;
    const syncUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (mounted) setAuthUserId(user?.id || '');
    };
    syncUser();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const id = session?.user?.id || '';
      setAuthUserId(id);
      if (id !== '65d9a126-bccd-4c9b-ab39-1f6cf381d1f5') {
        financeUnlockTokenRef.current = '';
        financeTrustedIpRef.current = false;
        localStorage.removeItem('vico_hub_trusted_ip_session');
        setFinanceTrustedIp(false);
        setFinanceUnlocked(false);
        setFinanceEntries([]); setFinanceCategories([]); setFinanceGoals([]); setFinanceWorkLogs([]);
        try { delete supabase.rest.headers['x-finance-unlock-token']; } catch (_) {}
        setActivePage((page) => page === 'Financeiro' ? 'Visão geral' : page);
      }
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  // SEGURANÇA DA SESSÃO: IP confiável é exceção total aos temporizadores.
  useEffect(() => {
    if (!authUserId) return undefined;

    const BACKGROUND_KEY = 'vico_hub_background_since';
    const IDLE_LIMIT = 5 * 60 * 1000;
    const BACKGROUND_LIMIT = 2 * 60 * 1000;
    let idleTimer = null;
    let ipCheckTimer = null;
    let signingOut = false;
    let firstIpCheck = true;

    const clearFinanceAuthorization = () => {
      const oldToken = financeUnlockTokenRef.current;
      if (oldToken) {
        supabase.functions.invoke('finance-security', { body: { action: 'lock' }, headers: { 'x-finance-unlock-token': oldToken } }).catch(() => {});
      }
      financeUnlockTokenRef.current = '';
      try { delete supabase.rest.headers['x-finance-unlock-token']; } catch (_) {}
      setFinanceUnlocked(false);
      setFinancePinModalOpen(false);
      setFinancePinValue('');
      setFinanceEntries([]);
      setFinanceCategories([]);
      setFinanceGoals([]);
      setFinanceWorkLogs([]);
    };

    const signOutForSecurity = async () => {
      if (signingOut) return;
      signingOut = true;
      localStorage.removeItem(BACKGROUND_KEY);
      localStorage.removeItem('vico_hub_trusted_ip_session');
      clearFinanceAuthorization();
      try { await supabase.auth.signOut(); }
      catch (error) { console.error('Erro ao encerrar sessão por segurança:', error); }
    };

    const verifyCurrentIp = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('finance-security', { body: { action: 'check' } });
        if (error) throw error;
        const trusted = Boolean(data?.trusted);
        const wasTrusted = financeTrustedIpRef.current;
        const trustedMarker = localStorage.getItem('vico_hub_trusted_ip_session') === '1';
        if (firstIpCheck) {
          firstIpCheck = false;
          if (!trusted && trustedMarker) {
            await signOutForSecurity();
            return false;
          }
        } else if (wasTrusted && !trusted) {
          await signOutForSecurity();
          return false;
        }
        if (trusted) localStorage.setItem('vico_hub_trusted_ip_session', '1');
        financeTrustedIpRef.current = trusted;
        setFinanceTrustedIp(trusted);
        setFinancePinConfigured(Boolean(data?.pinConfigured));
        if (trusted && data?.token) {
          window.clearTimeout(idleTimer);
          localStorage.removeItem(BACKGROUND_KEY);
          financeUnlockTokenRef.current = data.token;
          try { supabase.rest.headers['x-finance-unlock-token'] = data.token; } catch (_) {}
          setFinanceUnlocked(true);
        }
        return trusted;
      } catch (error) {
        console.error('Não foi possível validar o IP do Financeiro:', error);
        if (financeTrustedIpRef.current) {
          await signOutForSecurity();
          return false;
        }
        return false;
      }
    };

    const lockFinance = () => {
      if (financeTrustedIpRef.current) return;
      clearFinanceAuthorization();
    };

    const checkBackgroundTime = () => {
      if (financeTrustedIpRef.current) {
        localStorage.removeItem(BACKGROUND_KEY);
        return false;
      }
      const raw = localStorage.getItem(BACKGROUND_KEY);
      if (!raw) return false;
      const leftAt = Number(raw);
      if (!Number.isFinite(leftAt)) {
        localStorage.removeItem(BACKGROUND_KEY);
        return false;
      }
      const elapsed = Date.now() - leftAt;
      if (elapsed >= BACKGROUND_LIMIT) signOutForSecurity();
      else lockFinance();
      localStorage.removeItem(BACKGROUND_KEY);
      return true;
    };

    const resetIdleTimer = () => {
      if (financeTrustedIpRef.current || document.visibilityState !== 'visible' || signingOut) return;
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(signOutForSecurity, IDLE_LIMIT);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (!financeTrustedIpRef.current) {
          localStorage.setItem(BACKGROUND_KEY, String(Date.now()));
          lockFinance();
          window.clearTimeout(idleTimer);
        }
        return;
      }
      verifyCurrentIp().then(() => {
        checkBackgroundTime();
        resetIdleTimer();
      });
    };

    const handlePageShow = () => {
      verifyCurrentIp().then(() => {
        checkBackgroundTime();
        resetIdleTimer();
      });
    };

    const handlePageHide = () => {
      if (!financeTrustedIpRef.current) localStorage.setItem(BACKGROUND_KEY, String(Date.now()));
      window.clearTimeout(idleTimer);
    };

    const activityEvents = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel', 'click'];
    activityEvents.forEach((eventName) => window.addEventListener(eventName, resetIdleTimer, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('pagehide', handlePageHide);

    verifyCurrentIp().then(() => {
      checkBackgroundTime();
      resetIdleTimer();
    });
    ipCheckTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') verifyCurrentIp();
    }, 30000);

    return () => {
      window.clearTimeout(idleTimer);
      window.clearInterval(ipCheckTimer);
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, resetIdleTimer));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [authUserId]);


  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
useEffect(() => {
  const mobileScreen = window.matchMedia('(max-width: 700px)');

  const adjustSidebar = () => {
    if (mobileScreen.matches) {
      setSidebarCollapsed(false);
    }
  };

  adjustSidebar();

  mobileScreen.addEventListener('change', adjustSidebar);

  return () => {
    mobileScreen.removeEventListener('change', adjustSidebar);
  };
}, []);
  const [connectedPlatforms, setConnectedPlatforms] = useState([]);
  const [connectedAccounts, setConnectedAccounts] = useState({});
  const [connectingPlatform, setConnectingPlatform] = useState(null);

  const [platformConfirmation, setPlatformConfirmation] = useState(null);
  const [platformConfirmationChecked, setPlatformConfirmationChecked] =
    useState(false);
  const [platformNotice, setPlatformNotice] = useState(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState(null);

  const [posts, setPosts] = useState([]);
  const [reminderClock, setReminderClock] = useState(Date.now());
  const [showPostForm, setShowPostForm] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);

  const [postTitle, setPostTitle] = useState('');
  const [postDescription, setPostDescription] = useState('');
  const [postPlatform, setPostPlatform] = useState('');
  const [postType, setPostType] = useState('');
  const [postDate, setPostDate] = useState(dateInput(today));
  const [postTime, setPostTime] = useState('18:00');
  const [postSearch, setPostSearch] = useState('');

  const [calendarMonth, setCalendarMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const [liveTitle, setLiveTitle] = useState('');
  const [livePlatform, setLivePlatform] = useState('YouTube');
  const [lives, setLives] = useState([]);

  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationRead, setNotificationRead] = useState(false);
  const [productionNotifications, setProductionNotifications] = useState([]);
  const [noticeProgress, setNoticeProgress] = useState(100);

  const [theme, setTheme] = useState('Escuro');
  const [language, setLanguage] = useState('Português');
  const [density, setDensity] = useState('Confortável');

  const [aiInput, setAiInput] = useState('');

  // =====================================================
  // FINANCEIRO
  // =====================================================
  const [financeEntries, setFinanceEntries] = useState([]);
  const [financeCategories, setFinanceCategories] = useState([]);
  const [financeGoals, setFinanceGoals] = useState([]);
  const [financeWorkLogs, setFinanceWorkLogs] = useState([]);
  const [financeLoading, setFinanceLoading] = useState(false);
  const [financeSaving, setFinanceSaving] = useState(false);
  const [financeError, setFinanceError] = useState('');
  const [financeTab, setFinanceTab] = useState('Visão geral');
  const [financeUnlocked, setFinanceUnlocked] = useState(false);
  const [financeTrustedIp, setFinanceTrustedIp] = useState(false);
  const [financePinConfigured, setFinancePinConfigured] = useState(false);
  const [financePinModalOpen, setFinancePinModalOpen] = useState(false);
  const [financePinValue, setFinancePinValue] = useState('');
  const [financePinError, setFinancePinError] = useState('');
  const [financePinBusy, setFinancePinBusy] = useState(false);
  const financeUnlockTokenRef = useRef('');
  const financeTrustedIpRef = useRef(false);
  const [financeEntryForm, setFinanceEntryForm] = useState({
    type: 'income', description: '', amount: '', category_id: '',
    status: 'confirmed', entry_date: dateInput(today), source: '', notes: '',
  });
  const [financeCategoryForm, setFinanceCategoryForm] = useState({ name: '', type: 'expense' });
  const [financeGoalForm, setFinanceGoalForm] = useState({ title: '', target_amount: '', current_amount: '0', deadline: '' });
  const [financeWorkForm, setFinanceWorkForm] = useState({ project_name: '', description: '', hours: '', hourly_rate: '', work_date: dateInput(today) });
  const [financeProgressGoal, setFinanceProgressGoal] = useState('');
  const [financeProgressValue, setFinanceProgressValue] = useState('');

  // =====================================================
  // GERENCIADOR DE EQUIPE
  // =====================================================
  const [teams, setTeams] = useState([]);
  const [teamsLoaded, setTeamsLoaded] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [teamMembers, setTeamMembers] = useState([]);
  const [teamInvites, setTeamInvites] = useState([]);
  const [teamProjects, setTeamProjects] = useState([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamSaving, setTeamSaving] = useState(false);
  const [teamError, setTeamError] = useState('');
  const [teamTab, setTeamTab] = useState('Visão geral');
  const [teamForm, setTeamForm] = useState({ name: '', description: '' });
  const [teamInviteForm, setTeamInviteForm] = useState({ email: '', role: 'editor' });
  const [teamProjectForm, setTeamProjectForm] = useState({ name: '', description: '' });
  const [teamCurrentUserId, setTeamCurrentUserId] = useState('');

  // CENTRAL DE PRODUÇÃO (quadros e tarefas)
  const [productionBoards, setProductionBoards] = useState([]);
  const [productionBoardId, setProductionBoardId] = useState('');
  const [productionColumns, setProductionColumns] = useState([]);
  const [productionTasks, setProductionTasks] = useState([]);
  const [productionLoading, setProductionLoading] = useState(false);
  const [productionError, setProductionError] = useState('');
  const [productionBoardName, setProductionBoardName] = useState('');
  const [productionTaskForm, setProductionTaskForm] = useState({ title: '', description: '', script_text: '', original_video_url: '', content_platform: 'YouTube', content_format: 'Vídeo', priority: 'medium', due_date: '', column_id: '' });
  const [productionDraggedTaskId, setProductionDraggedTaskId] = useState('');
  const [selectedProductionTask, setSelectedProductionTask] = useState(null);
  const [productionPreviewUrls, setProductionPreviewUrls] = useState({ original: '', edited: '', thumbnail: '' });
  const [productionPreviewLoading, setProductionPreviewLoading] = useState(false);

  // Fecha automaticamente qualquer aviso após 4 segundos.
  useEffect(() => {
    if (!platformNotice) return undefined;

    setNoticeProgress(100);

    const startId = window.setTimeout(() => {
      setNoticeProgress(0);
    }, 20);

    const timeoutId = window.setTimeout(() => {
      setPlatformNotice(null);
    }, 4000);

    return () => {
      window.clearTimeout(startId);
      window.clearTimeout(timeoutId);
    };
  }, [platformNotice]);

  // =====================================================
  // ESTADO DOS ANALYTICS DO YOUTUBE
  // =====================================================

  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');
  const [analyticsPeriod, setAnalyticsPeriod] = useState('28');
  const [selectedAnalyticsVideo, setSelectedAnalyticsVideo] = useState(null);
  const [analyticsVideosExpanded, setAnalyticsVideosExpanded] = useState(false);

  // Interação com os gráficos gerais
  const [analyticsChartHover, setAnalyticsChartHover] = useState({});
  const [analyticsChartPinned, setAnalyticsChartPinned] = useState({});

  // Ponto selecionado no gráfico de retenção
  const [analyticsRetentionPoint, setAnalyticsRetentionPoint] = useState(null);
  const [aiMessages, setAiMessages] = useState([
    {
      role: 'assistant',
      text: 'Olá! Eu sou a Vico AI. Em breve vou ajudar com ideias, títulos, roteiros e análise do seu conteúdo. 💜',
    },
  ]);

  const mapPostFromDatabase = (post) => ({
    id: post.id,
    title: post.title,
    description: post.description || '',
    platform: post.platform,
    type: post.format || 'Vídeo',
    date: post.scheduled_date || dateInput(today),
    time: post.scheduled_time ? post.scheduled_time.slice(0, 5) : '18:00',
    reminderConfirmed: Boolean(post.reminder_confirmed),
    status:
      post.status === 'draft'
        ? 'Rascunho'
        : post.status === 'scheduled'
        ? 'Agendada'
        : 'Publicada',
  });

  // =====================================================
  // CARREGAMENTO DAS PLATAFORMAS
  // =====================================================

  const loadConnectedPlatforms = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;

      if (!user) {
        setConnectedPlatforms([]);
        setConnectedAccounts({});
        return;
      }

      const { data, error } = await supabase
        .from('platform_connections')
        .select('platform, status, account_name')
        .eq('user_id', user.id);

      if (error) throw error;

      const officialConnections = (data || []).filter((item) => {
        const integration = platformIntegrations[item.platform];

        return item.status === 'connected' && integration?.enabled === true;
      });

      const connected = officialConnections.map((item) => item.platform);

      const accounts = {};

      officialConnections.forEach((item) => {
        accounts[item.platform] = item.account_name || '';
      });

      setConnectedPlatforms([...new Set(connected)]);
      setConnectedAccounts(accounts);
    } catch (error) {
      console.error('Erro ao carregar plataformas:', error);
    }
  };

  useEffect(() => {
    loadConnectedPlatforms();
  }, []);

  // =====================================================
  // RETORNO DO GOOGLE OAUTH
  // =====================================================

  useEffect(() => {
    const handleOAuthReturn = async () => {
      const params = new URLSearchParams(window.location.search);

      const oauthStatus = params.get('youtube_oauth');
      const oauthMessage = params.get('message');

      if (!oauthStatus) return;

      setActivePage('Minhas plataformas');

      if (oauthStatus === 'success') {
        await loadConnectedPlatforms();

        setPlatformNotice({
          type: 'success',
          message: 'YouTube conectado com sucesso ao Vico Hub! 💜',
        });
      } else if (oauthStatus === 'error') {
        const message = oauthMessage
          ? decodeURIComponent(oauthMessage.replace(/\+/g, ' '))
          : 'Tente novamente.';

        setPlatformNotice({
          type: 'error',
          message: `Não foi possível conectar o YouTube: ${message}`,
        });
      }

      params.delete('youtube_oauth');
      params.delete('message');

      const query = params.toString();

      const cleanUrl =
        window.location.pathname +
        (query ? `?${query}` : '') +
        window.location.hash;

      window.history.replaceState({}, document.title, cleanUrl);
    };

    handleOAuthReturn();
  }, []);

  // =====================================================
  // CARREGAMENTO DAS PUBLICAÇÕES
  // =====================================================

  useEffect(() => {
    let active = true;

    const loadPosts = async () => {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;
        if (!user) return;

        const { data, error } = await supabase
          .from('posts')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;

        if (active) {
          setPosts((data || []).map(mapPostFromDatabase));
        }
      } catch (error) {
        console.error('Erro ao carregar publicações:', error);
      }
    };

    loadPosts();

    return () => {
      active = false;
    };
  }, []);

  // =====================================================
  // CARREGAMENTO DAS LIVES
  // =====================================================

  useEffect(() => {
    let active = true;

    const loadLives = async () => {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;
        if (!user) return;

        const { data, error } = await supabase
          .from('live_sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;

        if (active) {
          setLives(
            (data || []).map((live) => ({
              id: live.id,
              title: live.title,
              platform: live.platform,
              date: live.scheduled_date || dateInput(today),
              status: live.status === 'planned' ? 'Planejada' : live.status,
            }))
          );
        }
      } catch (error) {
        console.error('Erro ao carregar lives:', error);
      }
    };

    loadLives();

    return () => {
      active = false;
    };
  }, []);

  // =====================================================
  // CARREGAMENTO E AÇÕES DO FINANCEIRO
  // =====================================================
  useEffect(() => {
    let active = true;
    const loadFinanceData = async () => {
      if (!financeUnlocked || !isFinanceOwner) {
        setFinanceEntries([]); setFinanceCategories([]); setFinanceGoals([]); setFinanceWorkLogs([]);
        setFinanceLoading(false);
        return;
      }
      setFinanceLoading(true);
      setFinanceError('');
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user || user.id !== '65d9a126-bccd-4c9b-ab39-1f6cf381d1f5') throw new Error('Acesso não autorizado.');
        const [entriesResult, categoriesResult, goalsResult, workResult] = await Promise.all([
          supabase.from('finance_entries').select('*').eq('user_id', user.id).order('entry_date', { ascending: false }),
          supabase.from('finance_categories').select('*').eq('user_id', user.id).order('name'),
          supabase.from('finance_goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
          supabase.from('finance_work_logs').select('*').eq('user_id', user.id).order('work_date', { ascending: false }),
        ]);
        const firstError = entriesResult.error || categoriesResult.error || goalsResult.error || workResult.error;
        if (firstError) throw firstError;
        if (active) {
          setFinanceEntries(entriesResult.data || []); setFinanceCategories(categoriesResult.data || []);
          setFinanceGoals(goalsResult.data || []); setFinanceWorkLogs(workResult.data || []);
        }
      } catch (error) {
        console.error('Erro ao carregar financeiro:', error);
        if (active) setFinanceError(error.message || 'Não foi possível carregar os dados financeiros.');
      } finally { if (active) setFinanceLoading(false); }
    };
    loadFinanceData();
    return () => { active = false; };
  }, [financeUnlocked, isFinanceOwner]);

  const unlockFinance = async () => {
    if (financePinValue.length !== 4 || financePinBusy) return;
    setFinancePinBusy(true); setFinancePinError('');
    try {
      const action = financePinConfigured ? 'verify_pin' : 'set_pin';
      const { data, error } = await supabase.functions.invoke('finance-security', { body: { action, pin: financePinValue } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (!data?.token) throw new Error('Não foi possível autorizar o Financeiro.');
      financeUnlockTokenRef.current = data.token;
      try { supabase.rest.headers['x-finance-unlock-token'] = data.token; } catch (_) {}
      setFinancePinConfigured(true);
      setFinanceUnlocked(true);
      setFinancePinModalOpen(false);
      setFinancePinValue('');
      setFinanceError('');
    } catch (error) {
      setFinancePinError(error.message || 'Não foi possível validar o PIN.');
    } finally { setFinancePinBusy(false); }
  };

  const lockFinanceManually = () => {
    if (financeTrustedIp) return;
    const oldToken = financeUnlockTokenRef.current;
    if (oldToken) supabase.functions.invoke('finance-security', { body: { action: 'lock' }, headers: { 'x-finance-unlock-token': oldToken } }).catch(() => {});
    financeUnlockTokenRef.current = '';
    try { delete supabase.rest.headers['x-finance-unlock-token']; } catch (_) {}
    setFinanceUnlocked(false);
    setFinanceEntries([]); setFinanceCategories([]); setFinanceGoals([]); setFinanceWorkLogs([]);
  };

  useEffect(() => {
    if (!financeUnlocked || financeTrustedIp) return undefined;
    const refreshToken = async () => {
      const currentToken = financeUnlockTokenRef.current;
      if (!currentToken) return;
      try {
        const { data, error } = await supabase.functions.invoke('finance-security', {
          body: { action: 'refresh' }, headers: { 'x-finance-unlock-token': currentToken },
        });
        if (error || !data?.token) throw error || new Error(data?.error || 'Sessão expirada.');
        financeUnlockTokenRef.current = data.token;
        supabase.rest.headers['x-finance-unlock-token'] = data.token;
      } catch (error) {
        console.error('Não foi possível renovar a autorização do Financeiro:', error);
        lockFinanceManually();
      }
    };
    const timer = window.setInterval(refreshToken, 4 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [financeUnlocked, financeTrustedIp]);

  const getFinanceUser = async () => {
    if (!financeUnlocked && !financeTrustedIp) throw new Error('Desbloqueie o Financeiro com seu PIN antes de continuar.');
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!user || user.id !== '65d9a126-bccd-4c9b-ab39-1f6cf381d1f5') throw new Error('O Financeiro é exclusivo da conta proprietária do Vico Hub.');
    return user;
  };

  const saveFinanceEntry = async (event) => {
    event.preventDefault();
    setFinanceSaving(true);
    setFinanceError('');
    try {
      const user = await getFinanceUser();
      const amount = Number(financeEntryForm.amount);
      if (!financeEntryForm.description.trim() || !Number.isFinite(amount) || amount <= 0) {
        throw new Error('Preencha a descrição e informe um valor maior que zero.');
      }
      const payload = {
        user_id: user.id,
        type: financeEntryForm.type,
        description: financeEntryForm.description.trim(),
        amount,
        category_id: financeEntryForm.category_id || null,
        status: financeEntryForm.status,
        entry_date: financeEntryForm.entry_date,
        source: financeEntryForm.source.trim() || null,
        notes: financeEntryForm.notes.trim() || null,
      };
      const { data, error } = await supabase.from('finance_entries').insert(payload).select('*').single();
      if (error) throw error;
      setFinanceEntries((current) => [data, ...current]);
      setFinanceEntryForm({ type: 'income', description: '', amount: '', category_id: '', status: 'confirmed', entry_date: dateInput(new Date()), source: '', notes: '' });
      setFinanceTab('Lançamentos');
    } catch (error) {
      setFinanceError(error.message || 'Não foi possível salvar o lançamento.');
    } finally {
      setFinanceSaving(false);
    }
  };

  const saveFinanceCategory = async (event) => {
    event.preventDefault();
    if (!financeCategoryForm.name.trim()) return;
    setFinanceSaving(true);
    setFinanceError('');
    try {
      const user = await getFinanceUser();
      const { data, error } = await supabase.from('finance_categories').insert({
        user_id: user.id,
        name: financeCategoryForm.name.trim(),
        type: financeCategoryForm.type,
      }).select('*').single();
      if (error) throw error;
      setFinanceCategories((current) => [...current, data].sort((a, b) => a.name.localeCompare(b.name)));
      setFinanceCategoryForm({ name: '', type: 'expense' });
    } catch (error) {
      setFinanceError(error.message || 'Não foi possível criar a categoria.');
    } finally {
      setFinanceSaving(false);
    }
  };

  const deleteFinanceEntry = async (id) => {
    try {
      const user = await getFinanceUser();
      const { error } = await supabase.from('finance_entries').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      setFinanceEntries((current) => current.filter((entry) => entry.id !== id));
    } catch (error) {
      setFinanceError(error.message || 'Não foi possível excluir o lançamento.');
    }
  };

  const saveFinanceGoal = async (event) => {
    event.preventDefault();
    setFinanceSaving(true);
    setFinanceError('');
    try {
      const user = await getFinanceUser();
      const target = Number(financeGoalForm.target_amount);
      const current = Number(financeGoalForm.current_amount || 0);
      if (!financeGoalForm.title.trim() || !Number.isFinite(target) || target <= 0 || !Number.isFinite(current) || current < 0) {
        throw new Error('Informe um nome e um valor de meta válido.');
      }
      const goalData = {
        id: crypto.randomUUID(),
        user_id: user.id,
        title: financeGoalForm.title.trim(),
        target_amount: target,
        current_amount: current,
        deadline: financeGoalForm.deadline || null,
      };
      // Não solicita retorno da linha: a política SELECT exige PIN válido.
      const { error } = await supabase.from('finance_goals').insert(goalData);
      if (error) throw error;
      setFinanceGoals((items) => [
        { ...goalData, created_at: new Date().toISOString() },
        ...items,
      ]);
      setFinanceGoalForm({ title: '', target_amount: '', current_amount: '0', deadline: '' });
    } catch (error) {
      setFinanceError(error.message || 'Não foi possível criar a meta.');
    } finally {
      setFinanceSaving(false);
    }
  };

  const addFinanceGoalProgress = async (event) => {
    event.preventDefault();
    const goal = financeGoals.find((item) => item.id === financeProgressGoal);
    const increment = Number(financeProgressValue);
    if (!goal || !Number.isFinite(increment) || increment <= 0) return;
    setFinanceSaving(true);
    setFinanceError('');
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user || user.id !== '65d9a126-bccd-4c9b-ab39-1f6cf381d1f5') {
        throw new Error('O Financeiro é exclusivo da conta proprietária do Vico Hub.');
      }
      const nextAmount = Number(goal.current_amount || 0) + increment;
      // Não usa .select().single(): o SELECT das metas fica protegido pelo PIN.
      const { error } = await supabase.from('finance_goals').update({ current_amount: nextAmount }).eq('id', goal.id).eq('user_id', user.id);
      if (error) throw error;
      setFinanceGoals((items) => items.map((item) => item.id === goal.id ? { ...item, current_amount: nextAmount } : item));
      setFinanceProgressValue('');
    } catch (error) {
      setFinanceError(error.message || 'Não foi possível atualizar o progresso.');
    } finally {
      setFinanceSaving(false);
    }
  };

  const saveFinanceWorkLog = async (event) => {
    event.preventDefault();
    setFinanceSaving(true);
    setFinanceError('');
    try {
      const user = await getFinanceUser();
      const hours = Number(financeWorkForm.hours);
      const rate = Number(financeWorkForm.hourly_rate || 0);
      if (!financeWorkForm.project_name.trim() || !Number.isFinite(hours) || hours <= 0 || !Number.isFinite(rate) || rate < 0) {
        throw new Error('Informe o projeto, as horas e um valor por hora válido.');
      }
      const { data, error } = await supabase.from('finance_work_logs').insert({
        user_id: user.id,
        project_name: financeWorkForm.project_name.trim(),
        description: financeWorkForm.description.trim() || null,
        hours,
        hourly_rate: rate,
        total_amount: hours * rate,
        work_date: financeWorkForm.work_date,
      }).select('*').single();
      if (error) throw error;
      setFinanceWorkLogs((items) => [data, ...items]);
      setFinanceWorkForm({ project_name: '', description: '', hours: '', hourly_rate: '', work_date: dateInput(new Date()) });
    } catch (error) {
      setFinanceError(error.message || 'Não foi possível registrar o trabalho.');
    } finally {
      setFinanceSaving(false);
    }
  };

  // =====================================================
  // CARREGAMENTO E AÇÕES DO GERENCIADOR DE EQUIPE
  // =====================================================
  useEffect(() => {
    let active = true;
    const loadTeams = async () => {
      setTeamLoading(true);
      setTeamError('');
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!user) {
          if (active) {
            setTeams([]);
            setTeamCurrentUserId('');
          }
          return;
        }
        const { data, error } = await supabase.from('teams').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        if (active) {
          setTeamCurrentUserId(user.id);
          setTeams(data || []);
          setSelectedTeamId((current) => current || data?.[0]?.id || '');
        }
      } catch (error) {
        if (active) setTeamError(error.message || 'Não foi possível carregar suas equipes.');
      } finally {
        if (active) { setTeamLoading(false); setTeamsLoaded(true); }
      }
    };
    loadTeams();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const loadSelectedTeam = async () => {
      if (!selectedTeamId) {
        setTeamMembers([]);
        setTeamInvites([]);
        setTeamProjects([]);
        return;
      }
      setTeamLoading(true);
      setTeamError('');
      try {
        const [membersResult, invitesResult, projectsResult] = await Promise.all([
          supabase.from('team_members').select('*').eq('team_id', selectedTeamId).order('joined_at', { ascending: true }),
          supabase.from('team_invites').select('*').eq('team_id', selectedTeamId).order('created_at', { ascending: false }),
          supabase.from('team_projects').select('*').eq('team_id', selectedTeamId).order('created_at', { ascending: false }),
        ]);
        const firstError = membersResult.error || invitesResult.error || projectsResult.error;
        if (firstError) throw firstError;
        if (active) {
          setTeamMembers(membersResult.data || []);
          setTeamInvites(invitesResult.data || []);
          setTeamProjects(projectsResult.data || []);
        }
      } catch (error) {
        if (active) setTeamError(error.message || 'Não foi possível carregar os dados desta equipe.');
      } finally {
        if (active) setTeamLoading(false);
      }
    };
    loadSelectedTeam();
    return () => { active = false; };
  }, [selectedTeamId]);

  const getTeamUser = async () => {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!user) throw new Error('Entre na sua conta para gerenciar equipes.');
    return user;
  };

  const createTeam = async (event) => {
    event.preventDefault();
    if (!teamForm.name.trim()) return;
    setTeamSaving(true);
    setTeamError('');
    try {
      const user = await getTeamUser();
      const { data, error } = await supabase.from('teams').insert({
        owner_id: user.id,
        name: teamForm.name.trim(),
        description: teamForm.description.trim() || null,
      }).select('*').single();
      if (error) throw error;
      setTeams((current) => [data, ...current]);
      setSelectedTeamId(data.id);
      setTeamForm({ name: '', description: '' });
      // O criador também aparece na lista de membros como administrador.
      const { error: memberError } = await supabase.from('team_members').insert({
        team_id: data.id,
        user_id: user.id,
        role: 'admin',
      });
      if (memberError) {
        console.warn('Equipe criada, mas não foi possível registrar o proprietário como membro:', memberError);
      }
    } catch (error) {
      setTeamError(error.message || 'Não foi possível criar a equipe.');
    } finally {
      setTeamSaving(false);
    }
  };

  const createTeamInvite = async (event) => {
    event.preventDefault();
    if (!selectedTeamId || !teamInviteForm.email.trim()) return;
    setTeamSaving(true);
    setTeamError('');
    try {
      const user = await getTeamUser();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase.from('team_invites').insert({
        team_id: selectedTeamId,
        invited_by: user.id,
        email: teamInviteForm.email.trim().toLowerCase(),
        role: teamInviteForm.role,
        expires_at: expiresAt,
      }).select('*').single();
      if (error) throw error;
      setTeamInvites((current) => [data, ...current]);
      setTeamInviteForm({ email: '', role: 'editor' });
    } catch (error) {
      setTeamError(error.message || 'Não foi possível registrar o convite.');
    } finally {
      setTeamSaving(false);
    }
  };

  const updateTeamMemberRole = async (memberId, role) => {
    setTeamSaving(true);
    setTeamError('');
    try {
      const { data, error } = await supabase.from('team_members').update({ role }).eq('id', memberId).select('*').single();
      if (error) throw error;
      setTeamMembers((members) => members.map((member) => member.id === memberId ? data : member));
    } catch (error) {
      setTeamError(error.message || 'Não foi possível atualizar a função do membro.');
    } finally {
      setTeamSaving(false);
    }
  };

  const createTeamProject = async (event) => {
    event.preventDefault();
    if (!selectedTeamId || !teamProjectForm.name.trim()) return;
    setTeamSaving(true);
    setTeamError('');
    try {
      const user = await getTeamUser();
      const { data, error } = await supabase.from('team_projects').insert({
        team_id: selectedTeamId,
        name: teamProjectForm.name.trim(),
        description: teamProjectForm.description.trim() || null,
        status: 'active',
        created_by: user.id,
      }).select('*').single();
      if (error) throw error;
      setTeamProjects((current) => [data, ...current]);
      setTeamProjectForm({ name: '', description: '' });
    } catch (error) {
      setTeamError(error.message || 'Não foi possível criar o projeto.');
    } finally {
      setTeamSaving(false);
    }
  };

  // =====================================================
  // CENTRAL DE PRODUÇÃO: FLUXO DE CONTEÚDO
  // =====================================================
  useEffect(() => {
    let active = true;
    const loadBoards = async () => {
      if (!authUserId) { setProductionBoards([]); setProductionBoardId(''); return; }
      if (!teamsLoaded) return;
      setProductionLoading(true); setProductionError('');
      try {
        let query = supabase.from('kanban_boards').select('*').order('created_at', { ascending: false });
        if (selectedTeamId) query = query.or(`user_id.eq.${authUserId},team_id.eq.${selectedTeamId}`);
        else query = query.eq('user_id', authUserId);
        const { data, error } = await query;
        if (error) throw error;
        if (!active) return;
        let boards = data || [];
        if (selectedTeamId && boards.length) {
          const selectedTeam = teams.find((team) => team.id === selectedTeamId);
          const personalBoard = boards.find((board) => board.user_id === authUserId && !board.team_id);
          if (selectedTeam?.owner_id === authUserId && personalBoard) {
            const { data: linkedBoard, error: linkError } = await supabase.from('kanban_boards').update({ team_id: selectedTeamId }).eq('id', personalBoard.id).select('*').single();
            if (!linkError && linkedBoard) boards = boards.map((board) => board.id === linkedBoard.id ? linkedBoard : board);
          }
        }
        if (!boards.length) {
          const selectedTeam = teams.find((team) => team.id === selectedTeamId);
          const canCreateBoard = !selectedTeamId || selectedTeam?.owner_id === authUserId;
          if (canCreateBoard) {
            const { data: board, error: boardError } = await supabase.from('kanban_boards').insert({
              user_id: authUserId,
              team_id: selectedTeamId || null,
              title: 'Produção de Conteúdo',
              description: 'Fluxo geral de produção, da ideia à publicação.',
            }).select('*').single();
            if (boardError) throw boardError;
            const defaults = [
              { title: 'Ideias', position: 0, color: 'purple' },
              { title: 'Aguardando gravação', position: 1, color: 'blue' },
              { title: 'Aguardando edição', position: 2, color: 'orange' },
              { title: 'Aguardando thumb', position: 3, color: 'pink' },
              { title: 'Aguardando publicação', position: 4, color: 'violet' },
              { title: 'Publicado', position: 5, color: 'green' },
            ];
            const { error: columnsError } = await supabase.from('kanban_columns').insert(defaults.map((column) => ({ ...column, board_id: board.id })));
            if (columnsError) throw columnsError;
            boards = [board];
          }
        }
        setProductionBoards(boards);
        setProductionBoardId((current) => boards.some((board) => board.id === current) ? current : boards[0]?.id || '');
      } catch (error) {
        if (active) setProductionError(error.message || 'Não foi possível carregar a Central de Produção.');
      } finally {
        if (active) setProductionLoading(false);
      }
    };
    loadBoards();
    return () => { active = false; };
  }, [authUserId, selectedTeamId, teams, teamsLoaded]);

  useEffect(() => {
    let active = true;
    const loadBoardContent = async () => {
      if (!productionBoardId) { setProductionColumns([]); setProductionTasks([]); return; }
      setProductionLoading(true); setProductionError('');
      const [columns, tasks] = await Promise.all([
        supabase.from('kanban_columns').select('*').eq('board_id', productionBoardId).order('position'),
        supabase.from('kanban_tasks').select('*').eq('board_id', productionBoardId).order('position'),
      ]);
      if (!active) return;
      if (columns.error || tasks.error) {
        setProductionError(columns.error?.message || tasks.error?.message);
      } else {
        let loadedColumns = columns.data || [];
        const requiredStages = [
          { title: 'Ideias', position: 0, color: 'purple' },
          { title: 'Aguardando gravação', position: 1, color: 'blue' },
          { title: 'Aguardando edição', position: 2, color: 'orange' },
          { title: 'Aguardando thumb', position: 3, color: 'pink' },
          { title: 'Aguardando publicação', position: 4, color: 'violet' },
          { title: 'Publicado', position: 5, color: 'green' },
        ];
        const missingStages = requiredStages.filter((stage) => !loadedColumns.some((column) => (column.title || '').trim().toLowerCase() === stage.title.toLowerCase()));
        if (missingStages.length) {
          const { data: inserted, error: insertError } = await supabase.from('kanban_columns')
            .insert(missingStages.map((stage) => ({ ...stage, board_id: productionBoardId })))
            .select('*');
          if (insertError) setProductionError(`Não foi possível restaurar as etapas ausentes: ${insertError.message}`);
          else loadedColumns = [...loadedColumns, ...(inserted || [])];
        }
        if (!active) return;
        setProductionColumns(loadedColumns);
        setProductionTasks(tasks.data || []);
      }
      setProductionLoading(false);
    };
    loadBoardContent();
    return () => { active = false; };
  }, [productionBoardId]);

  const createProductionTask = async (event) => {
    event.preventDefault();
    if (!productionBoardId || !productionTaskForm.title.trim()) return;
    try {
      const columnId = productionTaskForm.column_id || productionColumns.find((column) => column.title === 'Ideias')?.id;
      if (!columnId) throw new Error('As etapas do quadro ainda estão sendo preparadas. Atualize a página e tente novamente.');
      const { data, error } = await supabase.from('kanban_tasks').insert({
        board_id: productionBoardId,
        column_id: columnId,
        title: productionTaskForm.title.trim(),
        description: productionTaskForm.description.trim() || null,
        script_text: productionTaskForm.script_text.trim() || null,
        original_video_url: productionTaskForm.original_video_url.trim() || null,
        content_platform: productionTaskForm.content_platform,
        content_format: productionTaskForm.content_format,
        production_status: 'Ideias',
        priority: productionTaskForm.priority,
        due_date: productionTaskForm.due_date || null,
        position: productionTasks.length,
        created_by: authUserId,
      }).select('*').single();
      if (error) throw error;
      setProductionTasks((items) => [...items, data]);
      setProductionTaskForm({ title: '', description: '', script_text: '', original_video_url: '', content_platform: 'YouTube', content_format: 'Vídeo', priority: 'medium', due_date: '', column_id: '' });
    } catch (error) { setProductionError(error.message || 'Não foi possível criar o conteúdo.'); }
  };

  const moveProductionTask = async (task, columnId) => {
    if (!columnId || task.column_id === columnId) return;
    const targetColumn = productionColumns.find((column) => column.id === columnId);
    const { error } = await supabase.from('kanban_tasks').update({ column_id: columnId, production_status: targetColumn?.title || null, updated_at: new Date().toISOString() }).eq('id', task.id);
    if (error) { setProductionError(error.message); return; }
    setProductionTasks((items) => items.map((item) => item.id === task.id ? { ...item, column_id: columnId, production_status: targetColumn?.title || item.production_status } : item));
  };

  const deleteProductionTask = async (taskId) => {
    const { error } = await supabase.from('kanban_tasks').delete().eq('id', taskId);
    if (error) setProductionError(error.message); else setProductionTasks((items) => items.filter((task) => task.id !== taskId));
  };

  const uploadProductionFile = async (task, field, file) => {
    if (!file || !productionBoardId) return;
    setProductionError('');
    try {
      const safeName = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${productionBoardId}/${task.id}/${field}-${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from('production-files').upload(path, file, { upsert: false });
      if (uploadError) throw uploadError;
      const { error: updateError } = await supabase.from('kanban_tasks').update({ [field]: path, updated_at: new Date().toISOString() }).eq('id', task.id);
      if (updateError) {
        await supabase.storage.from('production-files').remove([path]);
        throw updateError;
      }
      if (task[field]) await supabase.storage.from('production-files').remove([task[field]]);
      const updatedTask = { ...task, [field]: path };
      setProductionTasks((items) => items.map((item) => item.id === task.id ? updatedTask : item));
      setSelectedProductionTask((current) => current?.id === task.id ? updatedTask : current);
      const previewKey = field === 'edited_video_path' ? 'edited' : field === 'thumbnail_path' ? 'thumbnail' : field === 'original_video_path' ? 'original' : null;
      if (previewKey) {
        const { data: signedData } = await supabase.storage.from('production-files').createSignedUrl(path, 3600);
        if (signedData?.signedUrl) setProductionPreviewUrls((current) => ({ ...current, [previewKey]: signedData.signedUrl }));
      }
    } catch (error) {
      setProductionError(error.message || 'Não foi possível anexar o arquivo.');
    }
  };

  const openProductionFile = async (path) => {
    if (!path) return;
    const newWindow = window.open('about:blank', '_blank');
    const { data, error } = await supabase.storage.from('production-files').createSignedUrl(path, 3600);
    if (error || !data?.signedUrl) {
      if (newWindow) newWindow.close();
      setProductionError(error?.message || 'Não foi possível abrir o arquivo.');
      return;
    }
    if (newWindow) newWindow.location.href = data.signedUrl;
    else window.location.href = data.signedUrl;
  };

  const openProductionTaskDetails = async (task) => {
    setSelectedProductionTask(task);
    setProductionPreviewUrls({ original: task.original_video_url || '', edited: task.edited_video_url || '', thumbnail: task.thumbnail_url || '' });
    setProductionPreviewLoading(true);
    const fields = [['original', task.original_video_path], ['edited', task.edited_video_path], ['thumbnail', task.thumbnail_path]];
    const urls = { original: task.original_video_url || '', edited: task.edited_video_url || '', thumbnail: task.thumbnail_url || '' };
    for (const [key, path] of fields) {
      if (!path) continue;
      const { data, error } = await supabase.storage.from('production-files').createSignedUrl(path, 3600);
      if (!error && data?.signedUrl) urls[key] = data.signedUrl;
    }
    setProductionPreviewUrls(urls);
    setProductionPreviewLoading(false);
  };

  useEffect(() => {
    let active = true;
    const loadProductionNotifications = async () => {
      if (!authUserId) { setProductionNotifications([]); return; }
      const { data, error } = await supabase.from('production_notifications').select('*').eq('recipient_id', authUserId).is('read_at', null).order('created_at', { ascending: false }).limit(20);
      if (!active) return;
      if (!error) setProductionNotifications(data || []);
    };
    loadProductionNotifications();
    const refreshId = window.setInterval(loadProductionNotifications, 30000);
    return () => { active = false; window.clearInterval(refreshId); };
  }, [authUserId]);

  const openProductionNotification = async (notification) => {
    await supabase.from('production_notifications').update({ read_at: new Date().toISOString() }).eq('id', notification.id);
    setProductionNotifications((items) => items.filter((item) => item.id !== notification.id));
    setNotificationOpen(false);
    changePage('Central de Produção');
  };

  // =====================================================
  // DADOS GERAIS
  // =====================================================

  const connectedCount = connectedPlatforms.length;

  const scheduledPosts = posts.filter((post) => post.status === 'Agendada');

  // Atualiza o relógio enquanto o app está aberto para detectar lembretes vencidos.
  useEffect(() => {
    const intervalId = window.setInterval(() => setReminderClock(Date.now()), 30000);
    return () => window.clearInterval(intervalId);
  }, []);

  const dueReminders = scheduledPosts.filter((post) => {
    if (post.reminderConfirmed || !post.date) return false;
    const scheduledAt = new Date(`${post.date}T${post.time || '18:00'}:00`).getTime();
    return Number.isFinite(scheduledAt) && scheduledAt <= reminderClock;
  }).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  // Uma nova quantidade de agendamentos gera uma nova notificação não lida.
  useEffect(() => {
    setNotificationRead(false);
  }, [scheduledPosts.length]);

  const drafts = posts.filter((post) => post.status === 'Rascunho');

  const publishedPosts = posts.filter((post) => post.status === 'Publicada');

  const filteredPosts = useMemo(() => {
    const term = postSearch.toLowerCase();

    return posts.filter((post) =>
      `${post.title} ${post.platform} ${post.status}`
        .toLowerCase()
        .includes(term)
    );
  }, [posts, postSearch]);

  const changePage = (page) => {
    if (page === 'Financeiro' && !isFinanceOwner) return;
    setActivePage(page);
    setNotificationOpen(false);
  };

  const handlePostPlatformChange = (platformName) => {
    setPostPlatform(platformName);
    setPostType('');
  };

  // =====================================================
  // CONEXÃO E DESCONEXÃO DAS PLATAFORMAS
  // =====================================================

  const connectPlatform = async (name, action) => {
    const integration = platformIntegrations[name];

    if (!integration?.enabled) {
      setPlatformNotice({
        type: 'error',
        message: `A integração oficial do ${name} ainda está sendo preparada.`,
      });
      return;
    }

    try {
      setConnectingPlatform(name);

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;

      if (!user) {
        throw new Error('Você precisa estar autenticado no Vico Hub.');
      }

      // DESCONEXÃO
      if (action === 'disconnect') {
        if (!integration.disconnectFunction) {
          throw new Error('A função de desconexão não está configurada.');
        }

        const { data, error } = await supabase.functions.invoke(
          integration.disconnectFunction,
          {
            method: 'POST',
          }
        );

        if (error) throw error;

        if (!data?.success) {
          throw new Error(
            data?.error || `Não foi possível desconectar ${name}.`
          );
        }

        setConnectedPlatforms((current) =>
          current.filter((platform) => platform !== name)
        );

        setConnectedAccounts((current) => {
          const updated = { ...current };
          delete updated[name];
          return updated;
        });

        setPlatformNotice({
          type: 'success',
          message: `${name} desconectado com sucesso! 💜`,
        });

        setConnectingPlatform(null);
        return;
      }

      // CONEXÃO
      if (!integration.startFunction) {
        throw new Error('A função de conexão não está configurada.');
      }

      const { data, error } = await supabase.functions.invoke(
        integration.startFunction,
        {
          method: 'POST',
        }
      );

      if (error) throw error;

      if (!data?.url) {
        throw new Error(
          'A função de autenticação não retornou o endereço de autorização.'
        );
      }

      window.location.assign(data.url);
    } catch (error) {
      console.error(`Erro na integração ${name}:`, error);

      setPlatformNotice({
        type: 'error',
        message:
          error.message || `Não foi possível realizar a operação com ${name}.`,
      });

      setConnectingPlatform(null);
    }
  };

  const requestPlatformAction = (name, isConnected) => {
    setPlatformConfirmation({
      name,
      action: isConnected ? 'disconnect' : 'connect',
    });
    setPlatformConfirmationChecked(false);
    setPlatformNotice(null);
  };

  const confirmPlatformAction = () => {
    if (!platformConfirmation || !platformConfirmationChecked) return;

    const { name, action } = platformConfirmation;

    setPlatformConfirmation(null);
    setPlatformConfirmationChecked(false);
    connectPlatform(name, action);
  };

  // =====================================================
  // PUBLICAÇÕES
  // =====================================================

  const resetPostForm = () => {
    setShowPostForm(false);
    setEditingPostId(null);
    setPostTitle('');
    setPostDescription('');
    setPostPlatform('');
    setPostType('');
    setPostDate(dateInput(today));
    setPostTime('18:00');
  };

  const openNewPost = () => {
    resetPostForm();
    setShowPostForm(true);
  };

  const editPost = (post) => {
    const availableFormats = postFormats[post.platform] || [];

    setEditingPostId(post.id);
    setPostTitle(post.title);
    setPostDescription(post.description);
    setPostPlatform(post.platform);

    setPostType(
      availableFormats.includes(post.type)
        ? post.type
        : availableFormats[0] || ''
    );

    setPostDate(post.date);
    setPostTime(post.time);
    setShowPostForm(true);
  };

  const savePost = async (status) => {
    if (status === 'Agendada') {
      if (!postDate || !postTime) {
        setPlatformNotice({
          type: 'error',
          message: 'Escolha a data e o horário do agendamento.',
        });
        return;
      }
      const [year, month, day] = postDate.split('-').map(Number);
      const [hour, minute] = postTime.split(':').map(Number);
      const scheduledAt = new Date(year, month - 1, day, hour, minute);
      if (scheduledAt.getTime() <= Date.now()) {
        setPlatformNotice({
          type: 'error',
          message:
            'Não é possível agendar uma publicação para uma data ou horário que já passou.',
        });
        return;
      }
    }

    if (!postTitle.trim()) {
      setPlatformNotice({
        type: 'error',
        message: 'Adicione um título para continuar.',
      });
      return;
    }

    if (!postPlatform) {
      setPlatformNotice({
        type: 'error',
        message: 'Escolha uma plataforma para continuar.',
      });
      return;
    }

    if (!postType) {
      setPlatformNotice({
        type: 'error',
        message: 'Escolha um formato para continuar.',
      });
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Usuário não autenticado.');

      const postData = {
        title: postTitle.trim(),
        description: postDescription.trim(),
        platform: postPlatform,
        format: postType,
        scheduled_date: postDate || null,
        scheduled_time: postTime || null,
        reminder_confirmed: false,
        status:
          status === 'Rascunho'
            ? 'draft'
            : status === 'Agendada'
            ? 'scheduled'
            : 'published',
      };

      if (editingPostId) {
        const { data, error } = await supabase
          .from('posts')
          .update({
            ...postData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingPostId)
          .select()
          .single();

        if (error) throw error;

        setPosts((current) =>
          current.map((post) =>
            post.id === editingPostId ? mapPostFromDatabase(data) : post
          )
        );
      } else {
        const { data, error } = await supabase
          .from('posts')
          .insert({
            ...postData,
            user_id: user.id,
          })
          .select()
          .single();

        if (error) throw error;

        setPosts((current) => [mapPostFromDatabase(data), ...current]);
      }

      resetPostForm();
    } catch (error) {
      console.error('Erro ao salvar publicação:', error);

      setPlatformNotice({
        type: 'error',
        message: error.message || 'Não foi possível salvar a publicação.',
      });
    }
  };

  const requestDeletePost = (id) => {
    const post = posts.find((item) => item.id === id);
    setDeleteConfirmation({
      type: 'post',
      id,
      name: post?.title || 'esta publicação',
    });
  };

  const deletePost = async (id) => {
    try {
      const { error } = await supabase.from('posts').delete().eq('id', id);

      if (error) throw error;

      setPosts((current) => current.filter((post) => post.id !== id));
    } catch (error) {
      console.error('Erro ao excluir publicação:', error);
      setPlatformNotice({
        type: 'error',
        message: 'Não foi possível excluir a publicação.',
      });
    }
  };

  // =====================================================
  // LIVES
  // =====================================================

  const addLive = async () => {
    if (!liveTitle.trim()) {
      setPlatformNotice({
        type: 'error',
        message: 'Digite o nome da sua live.',
      });
      return;
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;
      if (!user) throw new Error('Usuário não autenticado.');

      const { data, error } = await supabase
        .from('live_sessions')
        .insert({
          user_id: user.id,
          title: liveTitle.trim(),
          platform: livePlatform,
          scheduled_date: dateInput(today),
          status: 'planned',
        })
        .select()
        .single();

      if (error) throw error;

      setLives((current) => [
        {
          id: data.id,
          title: data.title,
          platform: data.platform,
          date: data.scheduled_date || dateInput(today),
          status: 'Planejada',
        },
        ...current,
      ]);

      setLiveTitle('');
    } catch (error) {
      console.error('Erro ao salvar live:', error);

      setPlatformNotice({
        type: 'error',
        message: error.message || 'Não foi possível salvar a live.',
      });
    }
  };

  const requestDeleteLive = (id) => {
    const live = lives.find((item) => item.id === id);
    setDeleteConfirmation({
      type: 'live',
      id,
      name: live?.title || 'esta live',
    });
  };

  const deleteLive = async (id) => {
    try {
      const { error } = await supabase
        .from('live_sessions')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setLives((current) => current.filter((live) => live.id !== id));
    } catch (error) {
      console.error('Erro ao excluir live:', error);
      setPlatformNotice({
        type: 'error',
        message: 'Não foi possível excluir a live.',
      });
    }
  };

  const confirmScheduleReminder = async (postId) => {
    try {
      const { error } = await supabase
        .from('posts')
        .update({ reminder_confirmed: true })
        .eq('id', postId);

      if (error) throw error;

      setPosts((current) =>
        current.map((post) =>
          post.id === postId ? { ...post, reminderConfirmed: true } : post
        )
      );
    } catch (error) {
      console.error('Erro ao confirmar lembrete:', error);
      setPlatformNotice({
        type: 'error',
        message: 'Não foi possível confirmar o lembrete. Tente novamente.',
      });
    }
  };

  const confirmDelete = async () => {
    if (!deleteConfirmation) return;

    const confirmation = deleteConfirmation;
    setDeleteConfirmation(null);

    if (confirmation.type === 'post') {
      await deletePost(confirmation.id);
    } else if (confirmation.type === 'live') {
      await deleteLive(confirmation.id);
    }
  };

  // =====================================================
  // VICO AI
  // =====================================================

  const sendAiMessage = () => {
    if (!aiInput.trim()) return;

    const question = aiInput.trim();

    setAiMessages((current) => [
      ...current,
      { role: 'user', text: question },
      {
        role: 'assistant',
        text: 'Ainda estou sendo preparada! Nesta versão, a conversa é apenas demonstrativa. A integração com a inteligência artificial será adicionada em uma próxima etapa.',
      },
    ]);

    setAiInput('');
  };

  // =====================================================
  // LOGOS DAS PLATAFORMAS
  // =====================================================

  const renderPlatformLogo = (platform, suffix = '') => {
    if (platform.name === 'Instagram') {
      return (
        <svg
          viewBox="0 0 24 24"
          className="platform-logo"
          role="img"
          aria-label="Logo Instagram"
        >
          <defs>
            <linearGradient
              id={`instagram-gradient${suffix}`}
              x1="0%"
              y1="100%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#FEDA75" />
              <stop offset="30%" stopColor="#FA7E1E" />
              <stop offset="60%" stopColor="#D62976" />
              <stop offset="100%" stopColor="#962FBF" />
            </linearGradient>
          </defs>

          <path
            d={platform.icon.path}
            fill={`url(#instagram-gradient${suffix})`}
          />
        </svg>
      );
    }

    return (
      <svg
        viewBox="0 0 24 24"
        className="platform-logo"
        role="img"
        aria-label={`Logo ${platform.name}`}
      >
        <path d={platform.icon.path} fill={platform.color} />
      </svg>
    );
  };

  // =====================================================
  // CARTÕES DAS PLATAFORMAS
  // =====================================================

  const renderPlatformCards = (suffix = '') => (
    <div className="platform-grid">
      {platforms.map((platform) => {
        const connected = connectedPlatforms.includes(platform.name);

        const loading = connectingPlatform === platform.name;

        const integration = platformIntegrations[platform.name];

        const accountName = connectedAccounts[platform.name];

        return (
          <div className="platform-card" key={platform.name}>
            <div
              className="platform-icon"
              style={{
                background: platform.color + '20',
              }}
            >
              {renderPlatformLogo(platform, `${suffix}-${platform.name}`)}
            </div>

            <strong>{platform.name}</strong>

            <span className={connected ? 'connected' : 'disconnected'}>
              {connected ? 'Conectada ao Vico Hub' : 'Não conectada'}
            </span>

            {connected && accountName && (
              <small className="helper-text">{accountName}</small>
            )}

            {!integration.enabled && (
              <small className="helper-text">Integração em preparação</small>
            )}

            <button
              className="connect-button"
              onClick={() => requestPlatformAction(platform.name, connected)}
              disabled={loading || !integration.enabled}
              title={
                !integration.enabled
                  ? 'Integração ainda em preparação'
                  : undefined
              }
            >
              {loading ? (
                <>Processando...</>
              ) : connected ? (
                <>
                  <X size={15} />
                  Desconectar
                </>
              ) : (
                <>
                  <Plus size={15} />
                  Conectar
                </>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );

  // =====================================================
  // FORMULÁRIO DE PUBLICAÇÃO
  // =====================================================

  const renderPostForm = () => {
    const availableFormats = postFormats[postPlatform] || [];

    return (
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>{editingPostId ? 'Editar publicação' : 'Nova publicação'}</h2>

            <p>Organize o conteúdo que você pretende publicar.</p>
          </div>

          <button className="text-button" onClick={resetPostForm}>
            <X size={16} /> Fechar
          </button>
        </div>

        <div className="stat-card" style={{ display: 'grid', gap: 14 }}>
          <label className="form-label">Título</label>

          <input
            className="hub-input"
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            placeholder="Ex.: Construí uma base secreta no Minecraft..."
          />

          <label className="form-label">Descrição</label>

          <textarea
            className="hub-textarea"
            value={postDescription}
            onChange={(e) => setPostDescription(e.target.value)}
            placeholder="Escreva a descrição, legenda ou observações..."
            rows={4}
          />

          <div className="form-grid">
            <div>
              <label className="form-label">Plataforma</label>

              <select
                className="hub-input"
                value={postPlatform}
                onChange={(e) => handlePostPlatformChange(e.target.value)}
              >
                <option value="">Escolha uma plataforma</option>

                {platforms.map((platform) => (
                  <option key={platform.name} value={platform.name}>
                    {platform.name}
                  </option>
                ))}
              </select>
            </div>

            {postPlatform && (
              <div>
                <label className="form-label">Formato</label>

                <select
                  className="hub-input"
                  value={postType}
                  onChange={(e) => setPostType(e.target.value)}
                >
                  <option value="">Escolha um formato</option>

                  {availableFormats.map((format) => (
                    <option key={format} value={format}>
                      {format}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="form-label">Data</label>

              <input
                className="hub-input"
                type="date"
                min={dateInput(new Date())}
                value={postDate}
                onChange={(e) => setPostDate(e.target.value)}
              />
            </div>

            <div>
              <label className="form-label">Horário</label>

              <input
                className="hub-input"
                type="time"
                value={postTime}
                onChange={(e) => setPostTime(e.target.value)}
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              className="connect-button"
              onClick={() => savePost('Rascunho')}
            >
              <Save size={16} /> Salvar rascunho
            </button>

            <button
              className="primary-button"
              onClick={() => savePost('Agendada')}
            >
              <CalendarPlus size={16} />
              Salvar agendamento
            </button>
          </div>

          <small className="helper-text">
            A publicação será salva dentro do Vico Hub. O envio automático para
            as redes ainda depende das integrações oficiais.
          </small>
        </div>
      </section>
    );
  };

  // =====================================================
  // LISTA DE PUBLICAÇÕES
  // =====================================================

  const renderPostList = (items) => (
    <div className="post-list">
      {items.length === 0 ? (
        <div className="empty-state">
          <FileText size={30} />

          <strong>Nenhuma publicação por aqui</strong>

          <span>Crie uma publicação para ela aparecer nesta lista.</span>
        </div>
      ) : (
        items.map((post) => (
          <article className="post-row" key={post.id}>
            <div className="post-row-main">
              <strong>{post.title}</strong>

              <span>
                {post.platform} · {post.type} · {post.date} às {post.time}
              </span>

              {post.description && <small>{post.description}</small>}
            </div>

            <span className={`status-pill ${post.status.toLowerCase()}`}>
              {post.status}
            </span>

            <div className="post-actions">
              <button
                className="icon-button"
                title="Editar"
                onClick={() => editPost(post)}
              >
                <Settings size={16} />
              </button>

              <button
                className="icon-button"
                title="Excluir"
                onClick={() => requestDeletePost(post.id)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </article>
        ))
      )}
    </div>
  );

  // =====================================================
  // VISÃO GERAL
  // =====================================================

  const renderOverview = () => (
    <div className="dashboard">
      <section className="welcome-card">
        <div className="welcome-content">
          <span className="welcome-tag">SEU CENTRO DE CRIAÇÃO</span>

          <h1>Bem-vindo ao Vico Hub! 💜</h1>

          <p>
            Todas as suas plataformas, conteúdos e estatísticas em um só lugar.
          </p>
        </div>

        <div className="welcome-decoration">
          <Sparkles size={54} />
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Visão geral</h2>
            <p>Acompanhe o desempenho da sua criação.</p>
          </div>

          <span className="period-label">Seu espaço</span>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Visualizações</span>

              <span className="stat-icon purple">
                <Eye size={19} />
              </span>
            </div>

            <strong>--</strong>

            <small>Conecte uma plataforma para consultar</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Inscritos e seguidores</span>

              <span className="stat-icon pink">
                <Users size={19} />
              </span>
            </div>

            <strong>--</strong>

            <small>Conecte uma plataforma para consultar</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Publicações</span>

              <span className="stat-icon blue">
                <FileText size={19} />
              </span>
            </div>

            <strong>{posts.length}</strong>

            <small>
              {drafts.length} rascunhos · {scheduledPosts.length} agendadas
            </small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Plataformas</span>

              <span className="stat-icon yellow">
                <Radio size={19} />
              </span>
            </div>

            <strong>{connectedCount}/6</strong>

            <small>Plataformas conectadas oficialmente</small>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Minhas plataformas</h2>
            <p>Conecte suas redes sociais ao Vico Hub.</p>
          </div>

          <button
            className="text-button"
            onClick={() => changePage('Minhas plataformas')}
          >
            Ver todas →
          </button>
        </div>

        {renderPlatformCards('-dashboard')}
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Acesso rápido</h2>
            <p>Ferramentas para facilitar sua rotina.</p>
          </div>
        </div>

        <div className="quick-grid">
          <button
            className="quick-card"
            onClick={() => {
              changePage('Publicações');
              openNewPost();
            }}
          >
            <span className="quick-icon">
              <FileText size={22} />
            </span>

            <strong>Nova publicação</strong>

            <small>Organize seu próximo conteúdo.</small>
          </button>

          <button
            className="quick-card"
            onClick={() => changePage('Calendário')}
          >
            <span className="quick-icon">
              <CalendarDays size={22} />
            </span>

            <strong>Calendário</strong>

            <small>Visualize seus conteúdos.</small>
          </button>

          <button
            className="quick-card"
            onClick={() => changePage('Analytics')}
          >
            <span className="quick-icon">
              <BarChart3 size={22} />
            </span>

            <strong>Analytics</strong>

            <small>Acompanhe seus resultados.</small>
          </button>

          <button className="quick-card" onClick={() => changePage('Vico AI')}>
            <span className="quick-icon">
              <Sparkles size={22} />
            </span>

            <strong>Vico AI</strong>

            <small>Seu assistente de criação.</small>
          </button>
        </div>
      </section>

      <footer className="footer">
        <span>VICO HUB © 2026</span>
        <span>Feito para criadores 💜</span>
      </footer>
    </div>
  );

  // =====================================================
  // MINHAS PLATAFORMAS
  // =====================================================

  const renderPlatformsPage = () => (
    <div className="dashboard">
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Minhas plataformas</h2>

            <p>Gerencie suas redes sociais em um só lugar.</p>
          </div>

          <button className="text-button" onClick={loadConnectedPlatforms}>
            Atualizar conexões
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Plataformas disponíveis</span>

              <span className="stat-icon purple">
                <Users size={19} />
              </span>
            </div>

            <strong>6</strong>

            <small>Redes sociais compatíveis</small>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Contas conectadas</span>

              <span className="stat-icon pink">
                <Radio size={19} />
              </span>
            </div>

            <strong>{connectedCount}</strong>

            <small>Conexões oficiais ativas</small>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Suas redes sociais</h2>

            <p>Escolha uma plataforma para começar.</p>
          </div>
        </div>

        {renderPlatformCards('-platforms')}
      </section>

      <section className="section">
        <div className="stat-card">
          <div className="stat-top">
            <span>Central de integrações</span>

            <span className="stat-icon purple">
              <Sparkles size={19} />
            </span>
          </div>

          <strong>TikTok em integração</strong>

          <small>
          A integração com o TikTok está nos nossos planos! Em breve, você poderá conectar sua conta e gerenciar seus conteúdos diretamente pelo Vico Hub. 💜
          </small>
        </div>
      </section>

      <footer className="footer">
        <span>VICO HUB © 2026</span>
        <span>Feito para criadores 💜</span>
      </footer>
    </div>
  );

  // =====================================================
  // PUBLICAÇÕES
  // =====================================================

  const renderPostFormIfOpen = () => (showPostForm ? renderPostForm() : null);

  const renderPublicationsPage = () => (
    <div className="dashboard">
      {renderPostFormIfOpen()}

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Publicações</h2>

            <p>Crie, organize e acompanhe seus conteúdos.</p>
          </div>

          <button className="primary-button" onClick={openNewPost}>
            <Plus size={17} /> Nova publicação
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span>Todos os conteúdos</span>
            <strong>{posts.length}</strong>
            <small>Publicações cadastradas</small>
          </div>

          <div className="stat-card">
            <span>Rascunhos</span>
            <strong>{drafts.length}</strong>
            <small>Conteúdos ainda não agendados</small>
          </div>

          <div className="stat-card">
            <span>Agendadas</span>
            <strong>{scheduledPosts.length}</strong>
            <small>Planejadas para uma data</small>
          </div>

          <div className="stat-card">
            <span>Publicadas</span>
            <strong>{publishedPosts.length}</strong>
            <small>Marcadas como publicadas</small>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Seus conteúdos</h2>

            <p>Pesquise e edite suas publicações.</p>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 11,
            width: '100%',
            maxWidth: 560,
            padding: '0 14px',
            borderRadius: 16,
            border: '1px solid rgba(168, 85, 247, 0.28)',
            background: theme === 'Claro' ? '#f5effb' : '#1b1029',
            color: theme === 'Claro' ? '#6941a5' : '#c084fc',
            boxSizing: 'border-box',
          }}
        >
          <Search size={17} />
          <input
            aria-label="Buscar publicações"
            value={postSearch}
            onChange={(e) => setPostSearch(e.target.value)}
            placeholder="Buscar por título, plataforma ou status..."
            style={{
              flex: 1,
              minWidth: 0,
              height: 48,
              border: 0,
              outline: 0,
              background: 'transparent',
              color: 'inherit',
              fontSize: 14,
            }}
          />
          {postSearch && (
            <button
              type="button"
              aria-label="Limpar busca"
              onClick={() => setPostSearch('')}
              style={{
                border: 0,
                background: 'transparent',
                color: 'inherit',
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {renderPostList(filteredPosts)}
      </section>

      <footer className="footer">
        <span>VICO HUB © 2026</span>
        <span>Feito para criadores 💜</span>
      </footer>
    </div>
  );

  // =====================================================
  // CALENDÁRIO
  // =====================================================

  const renderCalendarPage = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const rawCells = [
      ...Array(firstDay).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
    const cells = [
      ...rawCells,
      ...Array(Math.max(0, 42 - rawCells.length)).fill(null),
    ];

    const monthName = calendarMonth.toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric',
    });

    return (
      <div className="dashboard">
        <section className="section">
          <div className="section-heading">
            <div>
              <h2>Calendário de conteúdo</h2>

              <p>Veja quando seus conteúdos estão planejados.</p>
            </div>

            <button
              className="primary-button"
              onClick={() => {
                changePage('Publicações');
                openNewPost();
              }}
            >
              <Plus size={16} /> Nova publicação
            </button>
          </div>

          <div className="calendar-toolbar">
            <button
              type="button"
              className="connect-button"
              onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
            >
              ← Anterior
            </button>

            <strong>{monthName}</strong>

            <div className="calendar-toolbar-actions">
              <button
                type="button"
                className="connect-button calendar-today-button"
                onClick={() =>
                  setCalendarMonth(
                    new Date(today.getFullYear(), today.getMonth(), 1)
                  )
                }
              >
                Hoje
              </button>
              <button
                type="button"
                className="connect-button"
                onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
              >
                Próximo →
              </button>
            </div>
          </div>

          <div className="calendar-grid">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
              <div className="calendar-weekday" key={day}>
                {day}
              </div>
            ))}

            {cells.map((day, index) => {
              const dayPosts = day
                ? posts.filter(
                    (post) =>
                      post.status !== 'Rascunho' &&
                      post.date === dateInput(new Date(year, month, day))
                  )
                : [];

              return (
                <div
                  className={`calendar-day ${day ? '' : 'muted-day'}`}
                  key={`${day}-${index}`}
                >
                  {day && (
                    <>
                      <span className="calendar-day-number">{day}</span>

                      {dayPosts.map((post) => (
                        <button
                          className="calendar-event"
                          key={post.id}
                          title={post.title}
                          onClick={() => {
                            changePage('Publicações');
                            editPost(post);
                          }}
                        >
                          {post.time} · {post.title}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <small className="helper-text">
            Clique em um conteúdo no calendário para editar.
          </small>
        </section>

        <footer className="footer">
          <span>VICO HUB © 2026</span>
          <span>Feito para criadores 💜</span>
        </footer>
      </div>
    );
  };

  // =====================================================
  // AGENDAMENTOS
  // =====================================================

  const renderSchedulePage = () => (
    <div className="dashboard">
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Agendamentos</h2>

            <p>Gerencie os conteúdos que você planejou para o futuro.</p>
          </div>

          <button
            className="primary-button"
            onClick={() => {
              changePage('Publicações');
              openNewPost();
            }}
          >
            <Plus size={16} /> Agendar conteúdo
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span>Agendamentos</span>
            <strong>{scheduledPosts.length}</strong>
            <small>Conteúdos na fila</small>
          </div>

          <div className="stat-card">
            <span>Próxima data</span>

            <strong>
              {scheduledPosts.length ? scheduledPosts[0].date : '--'}
            </strong>

            <small>Data do primeiro item da lista</small>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Fila de agendamentos</h2>

            <p>Edite ou remova seus planejamentos.</p>
          </div>
        </div>

        {renderPostList(scheduledPosts)}
      </section>

      <footer className="footer">
        <span>VICO HUB © 2026</span>
        <span>Feito para criadores 💜</span>
      </footer>
    </div>
  );

  // =====================================================
  // CARREGAMENTO DOS ANALYTICS DO YOUTUBE
  // =====================================================
  const getAnalyticsDates = (period) => {
    const end = new Date();
    end.setDate(end.getDate() - 1);
  
    const start = new Date(end);
  
    if (String(period) === 'all') {
      start.setFullYear(2005, 0, 1);
    } else {
      const days = Math.max(1, Number(period) || 28);
      start.setDate(start.getDate() - (days - 1));
    }
  
    const format = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
  
    return { startDate: format(start), endDate: format(end) };
  };
  
  const loadYoutubeAnalytics = async (period = analyticsPeriod) => {
    if (!connectedPlatforms.includes('YouTube')) {
      setAnalyticsError(
        'Conecte seu canal do YouTube para carregar os Analytics.'
      );
      setAnalyticsData(null);
      return;
    }
  
    try {
      setAnalyticsLoading(true);
      setAnalyticsError('');
  
      const dates = getAnalyticsDates(period);
  
      const { data, error } = await supabase.functions.invoke(
        'youtube-analytics',
        { body: dates }
      );
  
      if (error) throw error;
  
      if (!data?.success) {
        throw new Error(
          data?.error || 'Não foi possível carregar os Analytics.'
        );
      }
  
      setAnalyticsData(data);
  
      setSelectedAnalyticsVideo((current) => {
        if (!current) return null;
  
        const updatedVideo = data.videos?.find(
          (video) => video.videoId === current.videoId
        );
  
        return updatedVideo
          ? {
              ...updatedVideo,
              retention: current.retention,
              retentionLoading: current.retentionLoading,
              retentionError: current.retentionError,
            }
          : null;
      });
    } catch (error) {
      console.error('Erro ao carregar Analytics do YouTube:', error);
  
      setAnalyticsError(
        error?.message ||
          'Ocorreu um erro ao consultar os Analytics do YouTube.'
      );
    } finally {
      setAnalyticsLoading(false);
    }
  };
  
  // Busca a retenção individual de um vídeo.
  const loadVideoRetention = async (video) => {
    if (!video?.videoId) return;
  
    const videoId = video.videoId;
  
    setSelectedAnalyticsVideo({
      ...video,
      retention: null,
      retentionLoading: true,
      retentionError: '',
    });
  
    try {
      const dates = getAnalyticsDates(analyticsPeriod);
  
      const { data, error } = await supabase.functions.invoke(
        'youtube-analytics',
        {
          body: {
            ...dates,
            videoId,
          },
        }
      );
  
      if (error) throw error;
  
      if (!data?.success) {
        throw new Error(
          data?.error || 'Não foi possível carregar a retenção deste vídeo.'
        );
      }
  
      setSelectedAnalyticsVideo((current) => {
        if (current?.videoId !== videoId) return current;
  
        return {
          ...current,
          retention: data.retention || null,
          retentionLoading: false,
          retentionError: '',
        };
      });
    } catch (error) {
      console.error('Erro ao carregar retenção do vídeo:', error);
  
      setSelectedAnalyticsVideo((current) => {
        if (current?.videoId !== videoId) return current;
  
        return {
          ...current,
          retentionLoading: false,
          retentionError:
            error?.message || 'Não foi possível consultar a retenção.',
        };
      });
    }
  };
  
  useEffect(() => {
    if (activePage !== 'Analytics') return;
  
    if (connectedPlatforms.includes('YouTube')) {
      loadYoutubeAnalytics(analyticsPeriod);
    } else {
      setAnalyticsData(null);
      setSelectedAnalyticsVideo(null);
    }
  }, [activePage, connectedPlatforms]);
  
  const formatAnalyticsNumber = (value) =>
    new Intl.NumberFormat('pt-BR', {
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  
  const formatAnalyticsDuration = (seconds) => {
    const total = Math.max(0, Math.floor(Number(seconds || 0)));
    const minutes = Math.floor(total / 60);
    const remainingSeconds = total % 60;
  
    return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
  };
  
  const formatAnalyticsWatchTime = (minutes) => {
    const totalHours = Number(minutes || 0) / 60;
  
    return `${new Intl.NumberFormat('pt-BR', {
      maximumFractionDigits: 1,
    }).format(totalHours)} h`;
  };
  
  const formatAnalyticsMoney = (value) =>
    new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'USD',
    }).format(Number(value || 0));
  
  const trafficSourceLabel = (source) => {
    const labels = {
      YT_SEARCH: 'Pesquisa do YouTube',
      RELATED_VIDEO: 'Vídeos sugeridos',
      SUBSCRIBER: 'Feed de inscrições',
      YT_CHANNEL: 'Página do canal',
      NO_LINK_OTHER: 'Direto ou desconhecido',
      EXT_URL: 'Sites e aplicativos externos',
      PLAYLIST: 'Playlists',
      SHORTS: 'Feed dos Shorts',
      NOTIFICATION: 'Notificações',
      ADVERTISING: 'Publicidade',
    };
  
    return labels[source] || String(source || 'Outros').replaceAll('_', ' ');
  };
  
  const deviceLabel = (device) => {
    const labels = {
      MOBILE: 'Celular',
      DESKTOP: 'Computador',
      TABLET: 'Tablet',
      TV: 'TV',
      GAME_CONSOLE: 'Console',
      UNKNOWN: 'Não identificado',
    };
  
    return labels[device] || String(device || 'Outro');
  };
  
  // =====================================================
  // ANALYTICS
  // =====================================================
  
  const renderAnalyticsPage = () => {
    const overview = analyticsData?.overview || {};
    const videos = analyticsData?.videos || [];
    const trafficSources = analyticsData?.trafficSources || [];
    const devices = analyticsData?.devices || [];
    const dailyStats = analyticsData?.dailyStats || [];
    const monetization = analyticsData?.monetization;
  
    const maxTraffic = Math.max(
      1,
      ...trafficSources.map((item) => Number(item.views || 0))
    );
  
    const maxDevice = Math.max(
      1,
      ...devices.map((item) => Number(item.views || 0))
    );
  
    const formatDate = (date) => {
      const parts = String(date || '').split('-');
      if (parts.length !== 3) return date;
      return `${parts[2]}/${parts[1]}`;
    };
  
    // Gráficos de evolução do canal.
    const renderAnalyticsChart = ({
      title,
      description,
      dataKey,
      color,
      formatter,
    }) => {
      const chartData = dailyStats
        .filter(
          (item) =>
            item &&
            item.date &&
            Number.isFinite(Number(item[dataKey]))
        )
        .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  
      if (!chartData.length) {
        return (
          <div className="stat-card" style={{ display: 'grid', gap: 8 }}>
            <strong>{title}</strong>
            <small>{description}</small>
            <div className="empty-state">
              <BarChart3 size={25} />
              <span>
                Ainda não há dados diários disponíveis para este gráfico.
              </span>
            </div>
          </div>
        );
      }
  
      const values = chartData.map((item) => Number(item[dataKey] || 0));
      const maxValue = Math.max(1, ...values);
      const range = Math.max(1, maxValue);
  
      const chartWidth = 720;
      const chartHeight = 230;
      const paddingLeft = 55;
      const paddingRight = 20;
      const paddingTop = 20;
      const paddingBottom = 35;
  
      const plotWidth = chartWidth - paddingLeft - paddingRight;
      const plotHeight = chartHeight - paddingTop - paddingBottom;
  
      const points = chartData.map((item, index) => {
        const x =
          paddingLeft +
          (index / Math.max(1, chartData.length - 1)) * plotWidth;
  
        const y =
          paddingTop +
          ((maxValue - Number(item[dataKey] || 0)) / range) * plotHeight;
  
        return {
          x,
          y,
          value: Number(item[dataKey] || 0),
          date: item.date,
        };
      });
  
      const linePoints = points
        .map((point) => `${point.x},${point.y}`)
        .join(' ');
  
      const areaPoints = [
        `${points[0].x},${chartHeight - paddingBottom}`,
        ...points.map((point) => `${point.x},${point.y}`),
        `${points[points.length - 1].x},${chartHeight - paddingBottom}`,
      ].join(' ');
  
      return (
        <div className="stat-card" style={{ display: 'grid', gap: 12 }}>
          <div>
            <strong>{title}</strong>
            <small style={{ display: 'block', marginTop: 5 }}>
              {description}
            </small>
          </div>
  
          <div style={{ width: '100%', overflow: 'hidden' }}>
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              width="100%"
              role="img"
              aria-label={title}
              style={{ display: 'block', overflow: 'visible' }}
            >
              {[0, 1, 2, 3, 4].map((step) => {
                const y = paddingTop + (step / 4) * plotHeight;
                const value = maxValue - (step / 4) * range;
  
                return (
                  <g key={step}>
                    <line
                      x1={paddingLeft}
                      y1={y}
                      x2={chartWidth - paddingRight}
                      y2={y}
                      stroke="currentColor"
                      opacity="0.12"
                      strokeDasharray="4 5"
                    />
                    <text
                      x={paddingLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="currentColor"
                      opacity="0.6"
                      fontSize="11"
                    >
                      {formatAnalyticsNumber(value)}
                    </text>
                  </g>
                );
              })}
  
              <polygon
                points={areaPoints}
                fill={color}
                opacity="0.12"
              />
  
              <polyline
                points={linePoints}
                fill="none"
                stroke={color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
  
              {points.map((point, index) => (
                <circle
                  key={`${point.date}-${index}`}
                  cx={point.x}
                  cy={point.y}
                  r={chartData.length > 45 ? 3 : 4}
                  fill={color}
                  stroke="var(--card-bg, #171321)"
                  strokeWidth="2"
                >
                  <title>
                    {formatDate(point.date)}: {formatter(point.value)}
                  </title>
                </circle>
              ))}
  
              <text
                x={paddingLeft}
                y={chartHeight - 8}
                fill="currentColor"
                opacity="0.65"
                fontSize="11"
              >
                {formatDate(chartData[0].date)}
              </text>
  
              <text
                x={chartWidth - paddingRight}
                y={chartHeight - 8}
                textAnchor="end"
                fill="currentColor"
                opacity="0.65"
                fontSize="11"
              >
                {formatDate(chartData[chartData.length - 1].date)}
              </text>
            </svg>
          </div>
  
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12,
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: color,
              }}
            />
            <span style={{ opacity: 0.75 }}>{title}</span>
          </div>
        </div>
      );
    };
  
    // Gráfico de retenção de um vídeo.
    const renderRetentionChart = (retention) => {
      const points = (retention?.points || [])
        .filter(
          (point) =>
            Number.isFinite(Number(point.elapsedVideoTimeRatio)) &&
            Number.isFinite(Number(point.audienceWatchRatio))
        )
        .sort(
          (a, b) =>
            Number(a.elapsedVideoTimeRatio) -
            Number(b.elapsedVideoTimeRatio)
        );
  
      if (!points.length) {
        return (
          <div className="empty-state">
            <BarChart3 size={26} />
            <span>
              O YouTube ainda não disponibilizou dados de retenção para este vídeo.
            </span>
          </div>
        );
      }
  
      const width = 720;
      const height = 260;
      const left = 55;
      const right = 20;
      const top = 20;
      const bottom = 40;
  
      const plotWidth = width - left - right;
      const plotHeight = height - top - bottom;
  
      const maxRatio = Math.max(
        1,
        ...points.map((point) => Number(point.audienceWatchRatio || 0))
      );
  
      const chartPoints = points.map((point) => {
        const ratio = Number(point.elapsedVideoTimeRatio || 0);
        const value = Number(point.audienceWatchRatio || 0);
  
        return {
          x: left + ratio * plotWidth,
          y: top + (1 - value / maxRatio) * plotHeight,
          ratio,
          value,
          relative: Number(point.relativeRetentionPerformance || 0),
        };
      });
  
      const line = chartPoints
        .map((point) => `${point.x},${point.y}`)
        .join(' ');
  
      return (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ width: '100%', overflow: 'hidden' }}>
            <svg
              viewBox={`0 0 ${width} ${height}`}
              width="100%"
              role="img"
              aria-label="Gráfico de retenção do vídeo"
              style={{ display: 'block' }}
            >
              {[0, 1, 2, 3, 4].map((step) => {
                const value = maxRatio * (1 - step / 4);
                const y = top + (step / 4) * plotHeight;
  
                return (
                  <g key={step}>
                    <line
                      x1={left}
                      y1={y}
                      x2={width - right}
                      y2={y}
                      stroke="currentColor"
                      opacity="0.13"
                      strokeDasharray="4 5"
                    />
                    <text
                      x={left - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="currentColor"
                      opacity="0.65"
                    >
                      {(value * 100).toFixed(0)}%
                    </text>
                  </g>
                );
              })}
  
              <line
                x1={left}
                y1={height - bottom}
                x2={width - right}
                y2={height - bottom}
                stroke="currentColor"
                opacity="0.35"
              />
  
              <polyline
                points={line}
                fill="none"
                stroke="#a855f7"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
  
              {chartPoints.map((point, index) => (
                <circle
                  key={index}
                  cx={point.x}
                  cy={point.y}
                  r={points.length > 50 ? 2.5 : 4}
                  fill="#a855f7"
                  stroke="var(--card-bg, #171321)"
                  strokeWidth="1.5"
                >
                  <title>
                    Trecho: {(point.ratio * 100).toFixed(0)}% do vídeo
                    {' · '}
                    Índice: {(point.value * 100).toFixed(1)}%
                    {' · '}
                    Retenção relativa: {(point.relative * 100).toFixed(1)}%
                  </title>
                </circle>
              ))}
  
              <text
                x={left}
                y={height - 12}
                fontSize="11"
                fill="currentColor"
                opacity="0.65"
              >
                Início
              </text>
  
              <text
                x={width - right}
                y={height - 12}
                textAnchor="end"
                fontSize="11"
                fill="currentColor"
                opacity="0.65"
              >
                Final do vídeo
              </text>
            </svg>
          </div>
  
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12,
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: '#a855f7',
              }}
            />
            <span style={{ opacity: 0.75 }}>
              Índice de visualizações por trecho
            </span>
          </div>
  
          <small className="helper-text">
            O índice pode ultrapassar 100% quando partes do vídeo são assistidas
            novamente. Passe o mouse sobre os pontos para consultar os valores.
          </small>
  
          <div className="stats-grid">
            <div className="stat-card">
              <span>Pontos de retenção</span>
              <strong>{formatAnalyticsNumber(points.length)}</strong>
              <small>Trechos analisados</small>
            </div>
  
            <div className="stat-card">
              <span>Retenção relativa média</span>
              <strong>
                {(
                  (chartPoints.reduce(
                    (total, point) => total + point.relative,
                    0
                  ) /
                    chartPoints.length) *
                  100
                )
                  .toFixed(1)
                  .replace('.', ',')}
                %
              </strong>
              <small>Comparação com vídeos semelhantes</small>
            </div>
          </div>
        </div>
      );
    };
  
    return (
      <div className="dashboard">
        <section className="section">
          <div className="section-heading">
            <div>
              <h2>Analytics do YouTube</h2>
              <p>
                Desempenho do canal e dos vídeos conectados ao Vico Hub.
                {analyticsData?.channel?.title
                  ? ` · ${analyticsData.channel.title}`
                  : ''}
              </p>
            </div>
  
            <div
              style={{
                display: 'flex',
                gap: 10,
                alignItems: 'center',
                flexWrap: 'wrap',
              }}
            >
              <select
                className="hub-input"
                value={analyticsPeriod}
                onChange={(event) => {
                  const period = event.target.value;
                  setAnalyticsPeriod(period);
                  loadYoutubeAnalytics(period);
  
                  if (selectedAnalyticsVideo) {
                    loadVideoRetention(selectedAnalyticsVideo);
                  }
                }}
                style={{ width: 'auto', minWidth: 145 }}
                disabled={analyticsLoading}
              >
                <option value="7">Últimos 7 dias</option>
                <option value="28">Últimos 28 dias</option>
                <option value="90">Últimos 90 dias</option>
                <option value="365">Últimos 365 dias</option>
                <option value="all">Sempre (todo o período)</option>
              </select>
  
              <button
                className="connect-button"
                onClick={() => {
                  loadYoutubeAnalytics();
                  if (selectedAnalyticsVideo) {
                    loadVideoRetention(selectedAnalyticsVideo);
                  }
                }}
                disabled={
                  analyticsLoading || !connectedPlatforms.includes('YouTube')
                }
              >
                <RefreshCw size={15} />
                {analyticsLoading ? 'Atualizando...' : 'Atualizar'}
              </button>
            </div>
          </div>
  
          {!connectedPlatforms.includes('YouTube') && (
            <div className="stat-card" style={{ display: 'grid', gap: 12 }}>
              <strong>Seu YouTube ainda não está conectado</strong>
              <small>
                Conecte seu canal para consultar visualizações, desempenho dos
                vídeos e os demais indicadores disponíveis.
              </small>
              <button
                className="primary-button"
                onClick={() => changePage('Minhas plataformas')}
              >
                Conectar YouTube <ChevronRight size={15} />
              </button>
            </div>
          )}
  
          {analyticsLoading && !analyticsData && (
            <div className="empty-state">
              <BarChart3 size={30} />
              <strong>Buscando os dados do seu canal...</strong>
              <span>Isso pode levar alguns segundos.</span>
            </div>
          )}
  
          {analyticsError && (
            <div
              className="stat-card"
              style={{
                border: '1px solid rgba(248, 113, 113, 0.35)',
                display: 'grid',
                gap: 10,
              }}
            >
              <strong>Não foi possível carregar os Analytics</strong>
              <small>{analyticsError}</small>
              <button
                className="connect-button"
                onClick={() => loadYoutubeAnalytics()}
                disabled={analyticsLoading}
              >
                <RefreshCw size={15} /> Tentar novamente
              </button>
            </div>
          )}
  
          {analyticsData && (
            <>
              <div className="stats-grid" style={{ marginTop: 18 }}>
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Visualizações</span>
                    <span className="stat-icon purple">
                      <Eye size={19} />
                    </span>
                  </div>
                  <strong>{formatAnalyticsNumber(overview.views)}</strong>
                  <small>No período selecionado</small>
                </div>
  
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Tempo de exibição</span>
                    <span className="stat-icon blue">
                      <Clock size={19} />
                    </span>
                  </div>
                  <strong>
                    {formatAnalyticsWatchTime(overview.watchTimeMinutes)}
                  </strong>
                  <small>Horas assistidas</small>
                </div>
  
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Inscritos líquidos</span>
                    <span className="stat-icon pink">
                      <Users size={19} />
                    </span>
                  </div>
                  <strong>
                    {formatAnalyticsNumber(overview.subscribersNet)}
                  </strong>
                  <small>Ganhos menos perdidos no período</small>
                </div>
  
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Duração média</span>
                    <span className="stat-icon yellow">
                      <Play size={19} />
                    </span>
                  </div>
                  <strong>
                    {formatAnalyticsDuration(overview.averageViewDuration)}
                  </strong>
                  <small>Tempo médio por visualização</small>
                </div>
              </div>
  
              <div className="stats-grid" style={{ marginTop: 14 }}>
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Taxa média assistida</span>
                    <span className="stat-icon purple">
                      <BarChart3 size={19} />
                    </span>
                  </div>
                  <strong>
                    {Number(overview.averageViewPercentage || 0)
                      .toFixed(1)
                      .replace('.', ',')}
                    %
                  </strong>
                  <small>Percentual médio dos vídeos assistido</small>
                </div>
  
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Curtidas</span>
                    <span className="stat-icon pink">
                      <ThumbsUp size={19} />
                    </span>
                  </div>
                  <strong>{formatAnalyticsNumber(overview.likes)}</strong>
                  <small>No período selecionado</small>
                </div>
  
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Comentários</span>
                    <span className="stat-icon blue">
                      <MessageCircle size={19} />
                    </span>
                  </div>
                  <strong>{formatAnalyticsNumber(overview.comments)}</strong>
                  <small>No período selecionado</small>
                </div>
  
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Compartilhamentos</span>
                    <span className="stat-icon yellow">
                      <Share2 size={19} />
                    </span>
                  </div>
                  <strong>{formatAnalyticsNumber(overview.shares)}</strong>
                  <small>No período selecionado</small>
                </div>
              </div>
  
              <section className="section" style={{ marginTop: 24 }}>
                <div className="section-heading">
                  <div>
                    <h2>Evolução do canal</h2>
                    <p>
                      Acompanhe como os resultados do seu canal mudaram ao longo
                      do período selecionado.
                    </p>
                  </div>
                </div>
  
                <div className="stats-grid">
                  {renderAnalyticsChart({
                    title: 'Visualizações por dia',
                    description:
                      'Quantidade de visualizações recebidas diariamente.',
                    dataKey: 'views',
                    color: '#a855f7',
                    formatter: formatAnalyticsNumber,
                  })}
  
                  {renderAnalyticsChart({
                    title: 'Tempo de exibição por dia',
                    description: 'Horas assistidas diariamente.',
                    dataKey: 'watchTimeMinutes',
                    color: '#38bdf8',
                    formatter: formatAnalyticsWatchTime,
                  })}
                </div>
              </section>
  
              <small
                className="helper-text"
                style={{ display: 'block', marginTop: 12 }}
              >
                Período: {analyticsData.period?.startDate} até{' '}
                {analyticsData.period?.endDate}. Os relatórios do YouTube podem
                ter atraso na atualização.
              </small>
            </>
          )}
        </section>
  
        {analyticsData && (
          <>
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Desempenho dos vídeos</h2>
                  <p>
                    Os vídeos com mais visualizações no período selecionado.
                    Clique em um vídeo para ver seus Analytics individuais e a
                    retenção de público.
                  </p>
                </div>
                <span className="period-label">{videos.length} vídeos</span>
              </div>
  
              {videos.length === 0 ? (
                <div className="empty-state">
                  <Video size={30} />
                  <strong>Nenhum vídeo encontrado nesse período</strong>
                  <span>Tente selecionar um intervalo maior.</span>
                </div>
              ) : (
                <div className="post-list">
                  {videos
                    .slice(0, analyticsVideosExpanded ? videos.length : 10)
                    .map((video) => (
                      <button
                        type="button"
                        key={video.videoId}
                        className="post-row"
                        onClick={() => loadVideoRetention(video)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          cursor: 'pointer',
                          background:
                            selectedAnalyticsVideo?.videoId === video.videoId
                              ? 'rgba(168, 85, 247, 0.10)'
                              : undefined,
                          color: 'inherit',
                          border: 0,
                        }}
                      >
                        {video.thumbnail ? (
                          <img
                            src={video.thumbnail}
                            alt=""
                            style={{
                              width: 112,
                              aspectRatio: '16 / 9',
                              objectFit: 'cover',
                              borderRadius: 9,
                              flexShrink: 0,
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 112,
                              aspectRatio: '16 / 9',
                              borderRadius: 9,
                              display: 'grid',
                              placeItems: 'center',
                              background: 'rgba(168, 85, 247, 0.13)',
                              flexShrink: 0,
                            }}
                          >
                            <Video size={23} />
                          </div>
                        )}
  
                        <div className="post-row-main" style={{ minWidth: 0 }}>
                          <strong>{video.title}</strong>
                          <span>
                            {formatAnalyticsNumber(video.views)} visualizações ·{' '}
                            {formatAnalyticsWatchTime(video.watchTimeMinutes)}{' '}
                            assistidas
                          </span>
                          <small>
                            {formatAnalyticsNumber(video.likes)} curtidas ·{' '}
                            {formatAnalyticsNumber(video.comments)} comentários
                            ·{' '}
                            {Number(video.averageViewPercentage || 0)
                              .toFixed(1)
                              .replace('.', ',')}
                            % assistido em média
                          </small>
                        </div>
  
                        <ChevronRight size={18} />
                      </button>
                    ))}
                </div>
              )}
  
              {videos.length > 10 && (
                <button
                  type="button"
                  className="text-button analytics-show-more"
                  onClick={() =>
                    setAnalyticsVideosExpanded((expanded) => !expanded)
                  }
                >
                  {analyticsVideosExpanded
                    ? 'Mostrar menos'
                    : `Mostrar mais ${videos.length - 10} vídeos`}
                </button>
              )}
            </section>
  
            {selectedAnalyticsVideo && (
              <div
                className="analytics-modal-backdrop"
                role="presentation"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) {
                    setSelectedAnalyticsVideo(null);
                  }
                }}
              >
                <section
                  className="analytics-video-modal"
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Analytics do vídeo ${selectedAnalyticsVideo.title}`}
                >
                  <div className="section-heading">
                    <div style={{ minWidth: 0 }}>
                      <h2>Analytics do vídeo</h2>
                      <p>{selectedAnalyticsVideo.title}</p>
                    </div>
  
                    <button
                      className="text-button"
                      onClick={() => setSelectedAnalyticsVideo(null)}
                    >
                      <X size={16} /> Fechar
                    </button>
                  </div>
  
                  <div className="stats-grid">
                    <div className="stat-card">
                      <span>Visualizações</span>
                      <strong>
                        {formatAnalyticsNumber(selectedAnalyticsVideo.views)}
                      </strong>
                      <small>No período</small>
                    </div>
  
                    <div className="stat-card">
                      <span>Tempo assistido</span>
                      <strong>
                        {formatAnalyticsWatchTime(
                          selectedAnalyticsVideo.watchTimeMinutes
                        )}
                      </strong>
                      <small>Horas</small>
                    </div>
  
                    <div className="stat-card">
                      <span>Duração média</span>
                      <strong>
                        {formatAnalyticsDuration(
                          selectedAnalyticsVideo.averageViewDuration
                        )}
                      </strong>
                      <small>Por visualização</small>
                    </div>
  
                    <div className="stat-card">
                      <span>Percentual médio</span>
                      <strong>
                        {Number(
                          selectedAnalyticsVideo.averageViewPercentage || 0
                        )
                          .toFixed(1)
                          .replace('.', ',')}
                        %
                      </strong>
                      <small>Do vídeo assistido</small>
                    </div>
  
                    <div className="stat-card">
                      <span>Curtidas</span>
                      <strong>
                        {formatAnalyticsNumber(selectedAnalyticsVideo.likes)}
                      </strong>
                      <small>No período</small>
                    </div>
  
                    <div className="stat-card">
                      <span>Comentários</span>
                      <strong>
                        {formatAnalyticsNumber(selectedAnalyticsVideo.comments)}
                      </strong>
                      <small>No período</small>
                    </div>
  
                    <div className="stat-card">
                      <span>Compartilhamentos</span>
                      <strong>
                        {formatAnalyticsNumber(selectedAnalyticsVideo.shares)}
                      </strong>
                      <small>No período</small>
                    </div>
  
                    <div className="stat-card">
                      <span>Inscritos gerados</span>
                      <strong>
                        {formatAnalyticsNumber(
                          selectedAnalyticsVideo.subscribersGained
                        )}
                      </strong>
                      <small>Inscrições atribuídas ao vídeo</small>
                    </div>
                  </div>
  
                  <section className="section" style={{ marginTop: 24 }}>
                    <div className="section-heading">
                      <div>
                        <h2>Retenção de público</h2>
                        <p>
                          Veja como o público assistiu aos diferentes trechos
                          deste vídeo.
                        </p>
                      </div>
  
                      <span className="stat-icon purple">
                        <BarChart3 size={19} />
                      </span>
                    </div>
  
                    {selectedAnalyticsVideo.retentionLoading ? (
                      <div className="empty-state">
                        <BarChart3 size={28} />
                        <strong>Carregando retenção do vídeo...</strong>
                        <span>
                          Consultando os dados disponibilizados pelo YouTube.
                        </span>
                      </div>
                    ) : selectedAnalyticsVideo.retentionError ? (
                      <div className="stat-card" style={{ display: 'grid', gap: 10 }}>
                        <strong>Não foi possível carregar a retenção</strong>
                        <small>
                          {selectedAnalyticsVideo.retentionError}
                        </small>
                        <button
                          className="connect-button"
                          onClick={() =>
                            loadVideoRetention(selectedAnalyticsVideo)
                          }
                        >
                          <RefreshCw size={15} /> Tentar novamente
                        </button>
                      </div>
                    ) : (
                      renderRetentionChart(selectedAnalyticsVideo.retention)
                    )}
                  </section>
                </section>
              </div>
            )}
  
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Engajamento e crescimento</h2>
                  <p>Interações e inscrições atribuídas ao canal.</p>
                </div>
              </div>
  
              <div className="stats-grid">
                <div className="stat-card">
                  <span>Inscritos ganhos</span>
                  <strong>
                    {formatAnalyticsNumber(overview.subscribersGained)}
                  </strong>
                  <small>No período</small>
                </div>
  
                <div className="stat-card">
                  <span>Inscritos perdidos</span>
                  <strong>
                    {formatAnalyticsNumber(overview.subscribersLost)}
                  </strong>
                  <small>No período</small>
                </div>
  
                <div className="stat-card">
                  <span>Compartilhamentos</span>
                  <strong>{formatAnalyticsNumber(overview.shares)}</strong>
                  <small>Conteúdo compartilhado</small>
                </div>
  
                <div className="stat-card">
                  <span>Interações</span>
                  <strong>
                    {formatAnalyticsNumber(
                      Number(overview.likes || 0) +
                        Number(overview.comments || 0) +
                        Number(overview.shares || 0)
                    )}
                  </strong>
                  <small>Curtidas + comentários + compartilhamentos</small>
                </div>
              </div>
            </section>
  
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Monetização</h2>
                  <p>Receita estimada informada pela API do YouTube.</p>
                </div>
                <span className="stat-icon yellow">
                  <DollarSign size={19} />
                </span>
              </div>
  
              {monetization ? (
                <div className="stats-grid">
                  <div className="stat-card">
                    <span>Receita estimada</span>
                    <strong>
                      {formatAnalyticsMoney(monetization.estimatedRevenue)}
                    </strong>
                    <small>Moeda retornada pela API: USD</small>
                  </div>
  
                  <div className="stat-card">
                    <span>Receita de anúncios</span>
                    <strong>
                      {formatAnalyticsMoney(monetization.estimatedAdRevenue)}
                    </strong>
                    <small>Receita estimada de anúncios</small>
                  </div>
                </div>
              ) : (
                <div className="stat-card">
                  <strong>Receita indisponível</strong>
                  <small>
                    O YouTube não retornou dados de monetização para esse
                    período. Isso pode acontecer quando o canal não está
                    qualificado ou quando os dados ainda não estão disponíveis.
                  </small>
                </div>
              )}
            </section>
  
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Fontes de tráfego</h2>
                  <p>De onde vieram as visualizações do canal.</p>
                </div>
              </div>
  
              {trafficSources.length ? (
                <div style={{ display: 'grid', gap: 14 }}>
                  {trafficSources.map((item) => (
                    <div key={item.insightTrafficSourceType}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 12,
                          marginBottom: 6,
                        }}
                      >
                        <strong style={{ fontSize: 13 }}>
                          {trafficSourceLabel(item.insightTrafficSourceType)}
                        </strong>
                        <span>{formatAnalyticsNumber(item.views)}</span>
                      </div>
  
                      <div
                        style={{
                          height: 8,
                          borderRadius: 99,
                          background: 'rgba(168, 85, 247, 0.13)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${Math.min(
                              100,
                              (Number(item.views || 0) / maxTraffic) * 100
                            )}%`,
                            height: '100%',
                            borderRadius: 99,
                            background:
                              'linear-gradient(90deg, #7c3aed, #c084fc)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <span>
                    Sem dados de fontes de tráfego para esse período.
                  </span>
                </div>
              )}
            </section>
  
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Dispositivos</h2>
                  <p>Quais aparelhos foram usados para assistir ao canal.</p>
                </div>
              </div>
  
              {devices.length ? (
                <div className="stats-grid">
                  {devices.map((item) => {
                    const DeviceIcon =
                      item.deviceType === 'MOBILE'
                        ? Smartphone
                        : item.deviceType === 'TABLET'
                        ? Tablet
                        : Monitor;
  
                    return (
                      <div className="stat-card" key={item.deviceType}>
                        <div className="stat-top">
                          <span>{deviceLabel(item.deviceType)}</span>
                          <span className="stat-icon purple">
                            <DeviceIcon size={19} />
                          </span>
                        </div>
  
                        <strong>{formatAnalyticsNumber(item.views)}</strong>
  
                        <small>
                          {(
                            (Number(item.views || 0) / maxDevice) *
                            100
                          )
                            .toFixed(1)
                            .replace('.', ',')}
                          % das visualizações por dispositivo
                        </small>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state">
                  <span>Sem dados de dispositivos para esse período.</span>
                </div>
              )}
            </section>
  
            <small
              className="helper-text"
              style={{ display: 'block', marginTop: 8 }}
            >
              Observação: estes são os indicadores disponibilizados pela API
              oficial. Alguns dados podem não aparecer para canais ou períodos
              sem volume suficiente. A receita é exibida em dólar porque a
              função ainda consulta o padrão USD da API.
            </small>
          </>
        )}
  
        <footer className="footer">
          <span>VICO HUB © 2026</span>
          <span>Feito para criadores 💜</span>
        </footer>
      </div>
    );
  };
  
  // =====================================================
  // CENTRAL DE LIVES
  // =====================================================

  const renderLivesPage = () => (
    <div className="dashboard">
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Central de lives</h2>

            <p>Planeje suas transmissões e organize suas próximas lives.</p>
          </div>
        </div>

        <div className="stat-card" style={{ display: 'grid', gap: 12 }}>
          <div className="stat-top">
            <strong>Planejar uma live</strong>

            <span className="stat-icon purple">
              <Radio size={19} />
            </span>
          </div>

          <label className="form-label">Nome da transmissão</label>

          <input
            className="hub-input"
            value={liveTitle}
            onChange={(e) => setLiveTitle(e.target.value)}
            placeholder="Ex.: Sobrevivendo 100 dias no Minecraft"
          />

          <label className="form-label">Plataforma</label>

          <select
            className="hub-input"
            value={livePlatform}
            onChange={(e) => setLivePlatform(e.target.value)}
          >
            {platforms.map((platform) => (
              <option key={platform.name}>{platform.name}</option>
            ))}
          </select>

          <button className="primary-button" onClick={addLive}>
            <Plus size={16} /> Adicionar à agenda
          </button>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Lives planejadas</h2>

            <p>Suas transmissões cadastradas.</p>
          </div>
        </div>

        {lives.length === 0 ? (
          <div className="empty-state">
            <Video size={30} />

            <strong>Nenhuma live planejada</strong>

            <span>Adicione sua primeira transmissão acima.</span>
          </div>
        ) : (
          <div className="post-list">
            {lives.map((live) => (
              <article className="post-row" key={live.id}>
                <div className="post-row-main">
                  <strong>{live.title}</strong>

                  <span>
                    {live.platform} · {live.date}
                  </span>
                </div>

                <span className="status-pill rascunho">{live.status}</span>

                <button
                  className="icon-button"
                  title="Excluir"
                  onClick={() => requestDeleteLive(live.id)}
                >
                  <Trash2 size={16} />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="stat-card">
          <div className="stat-top">
            <span>Transmitir ao vivo</span>

            <span className="stat-icon purple">
              <MonitorPlay size={19} />
            </span>
          </div>

          <strong>Integração com OBS em uma próxima etapa</strong>

          <small>
            Esta central organiza o planejamento. Ela ainda não inicia
            transmissões nem gera chaves de transmissão.
          </small>
        </div>
      </section>

      <footer className="footer">
        <span>VICO HUB © 2026</span>
        <span>Feito para criadores 💜</span>
      </footer>
    </div>
  );

  // =====================================================
  // VICO AI
  // =====================================================

  const renderAiPage = () => (
    <div className="dashboard">
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Vico AI</h2>

            <p>Sua parceira inteligente para criar conteúdos melhores.</p>
          </div>

          <span className="period-label">
            20 pontos/dia no plano gratuito planejado
          </span>
        </div>

        <div className="ai-panel">
          <div className="ai-heading">
            <span className="ai-avatar">
              <Sparkles size={23} />
            </span>

            <div>
              <strong>Vico AI</strong>

              <small>Especialista e parceira de criação</small>
            </div>
          </div>

          <div className="ai-messages">
            {aiMessages.map((message, index) => (
              <div className={`ai-message ${message.role}`} key={index}>
                {message.text}
              </div>
            ))}
          </div>

          <div className="ai-input-row">
            <input
              className="hub-input"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendAiMessage()}
              placeholder="Peça uma ideia de vídeo, título ou roteiro..."
            />

            <button
              className="primary-button"
              onClick={sendAiMessage}
              aria-label="Enviar mensagem"
            >
              <Send size={17} />
            </button>
          </div>

          <small className="helper-text">
            Chat demonstrativo: a IA real e o sistema de pontos serão integrados
            em uma próxima etapa.
          </small>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <h2>O que a Vico AI poderá fazer</h2>

            <p>Ferramentas planejadas para ajudar na sua rotina.</p>
          </div>
        </div>

        <div className="quick-grid">
          <div className="quick-card">
            <Sparkles size={22} />

            <strong>Ideias de conteúdo</strong>

            <small>Novos temas para vídeos e Shorts.</small>
          </div>

          <div className="quick-card">
            <FileText size={22} />

            <strong>Títulos e descrições</strong>

            <small>Textos preparados para cada plataforma.</small>
          </div>

          <div className="quick-card">
            <Video size={22} />

            <strong>Roteiros</strong>

            <small>Estrutura para vídeos e séries.</small>
          </div>

          <div className="quick-card">
            <BarChart3 size={22} />

            <strong>Análise do canal</strong>

            <small>Diagnósticos baseados nos seus dados autorizados.</small>
          </div>
        </div>
      </section>

      <footer className="footer">
        <span>VICO HUB © 2026</span>
        <span>Feito para criadores 💜</span>
      </footer>
    </div>
  );

  // =====================================================
  // CONFIGURAÇÕES
  // =====================================================

  const renderSettingsPage = () => (
    <div className="dashboard">
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Configurações</h2>

            <p>Personalize a experiência do seu Vico Hub.</p>
          </div>
        </div>

        <div className="settings-list">
          <div className="settings-card">
            <div>
              <strong>Idioma</strong>

              <small>Escolha o idioma da interface.</small>
            </div>

            <select
              className="hub-input settings-control"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option>Português</option>
              <option>English</option>
              <option>Español</option>
            </select>
          </div>

          <div className="settings-card">
            <div>
              <strong>Tema</strong>

              <small>Escolha a aparência do aplicativo.</small>
            </div>

            <select
              className="hub-input settings-control"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              <option>Escuro</option>
              <option>Claro</option>
              <option>Automático</option>
            </select>
          </div>

          <div className="settings-card">
            <div>
              <strong>Densidade</strong>

              <small>Controle o espaçamento dos elementos.</small>
            </div>

            <select
              className="hub-input settings-control"
              value={density}
              onChange={(e) => setDensity(e.target.value)}
            >
              <option>Confortável</option>
              <option>Compacto</option>
              <option>Espaçoso</option>
            </select>
          </div>
        </div>

        <div className="stat-card" style={{ marginTop: 18 }}>
          <div className="stat-top">
            <span>Preferências atuais</span>

            <span className="stat-icon purple">
              {theme === 'Claro' ? <Sun size={19} /> : <Moon size={19} />}
            </span>
          </div>

          <strong>
            {theme} · {language}
          </strong>

          <small>
            Espaçamento: {density}. Nesta versão, as opções atualizam a seleção
            visual; salvar preferências na conta será implementado com o sistema
            de usuários.
          </small>
        </div>
      </section>

      <footer className="footer">
        <span>VICO HUB © 2026</span>
        <span>Feito para criadores 💜</span>
      </footer>
    </div>
  );

  // =====================================================
  // PÁGINA FINANCEIRO
  // =====================================================
  const renderFinancePage = () => {
    const money = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));
    const confirmedEntries = financeEntries.filter((entry) => entry.status === 'confirmed');
    const incomeTotal = confirmedEntries.filter((entry) => entry.type === 'income').reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
    const expenseTotal = confirmedEntries.filter((entry) => entry.type === 'expense').reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
    const balance = incomeTotal - expenseTotal;
    const pendingTotal = financeEntries.filter((entry) => entry.status === 'pending').reduce((sum, entry) => sum + (entry.type === 'income' ? Number(entry.amount || 0) : -Number(entry.amount || 0)), 0);
    const workTotal = financeWorkLogs.reduce((sum, item) => sum + Number(item.total_amount || 0), 0);
    const formatDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString('pt-BR') : 'Sem data';
    const categoryName = (id) => financeCategories.find((category) => category.id === id)?.name || 'Sem categoria';
    const tabs = ['Visão geral', 'Lançamentos', 'Metas', 'Trabalho'];

    return (
      <div className="dashboard finance-page">
        <section className="section">
          <div className="section-heading">
            <div>
              <h2>Financeiro</h2>
              <p>Organize receitas, despesas e o valor do seu trabalho como criador.</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="period-label">{financeTrustedIp ? 'IP confiável' : financeUnlocked ? 'Desbloqueado' : 'Valores protegidos'}</span>
              <button type="button" className="icon-button" title={financeTrustedIp ? 'Proteção pelo IP confiável' : financeUnlocked ? 'Ocultar dados financeiros' : 'Mostrar dados financeiros'} disabled={financeTrustedIp} onClick={() => financeTrustedIp ? null : financeUnlocked ? lockFinanceManually() : (setFinancePinValue(''), setFinancePinError(''), setFinancePinModalOpen(true))} style={{ width: 42, height: 42, borderRadius: 12, border: '1px solid rgba(168, 85, 247, .35)' }}>
                {financeUnlocked || financeTrustedIp ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {financeError && <div className="finance-error">{financeError}</div>}
          {!financeUnlocked && !financeTrustedIp ? (
            <div style={{ minHeight: 320, display: 'grid', placeItems: 'center', textAlign: 'center', padding: 32, border: '1px solid rgba(168,85,247,.22)', borderRadius: 18, background: 'rgba(22,13,34,.55)' }}>
              <div style={{ maxWidth: 390 }}>
                <div style={{ width: 64, height: 64, margin: '0 auto 16px', display: 'grid', placeItems: 'center', borderRadius: 20, background: 'rgba(168,85,247,.14)', color: '#c084fc' }}><ShieldCheck size={30} /></div>
                <h3 style={{ margin: '0 0 8px', fontSize: 19 }}>Seu Financeiro está protegido</h3>
                <p style={{ margin: '0 0 20px', color: 'var(--muted, #a99bb8)', lineHeight: 1.6 }}>Os valores, lançamentos, metas e informações estão ocultos. Confirme seu PIN de 4 dígitos para visualizar.</p>
                <button type="button" className="primary-button" onClick={() => { setFinancePinValue(''); setFinancePinError(''); setFinancePinModalOpen(true); }}>{financePinConfigured ? 'Desbloquear com PIN' : 'Configurar meu PIN'}</button>
              </div>
            </div>
          ) : financeLoading ? (
            <div className="empty-state"><RefreshCw size={24} /><strong>Carregando financeiro...</strong></div>
          ) : (
            <>
              <div className="finance-tabs">
                {tabs.map((tab) => <button key={tab} className={`finance-tab ${financeTab === tab ? 'active' : ''}`} onClick={() => setFinanceTab(tab)}>{tab}</button>)}
              </div>

              {financeTab === 'Visão geral' && (
                <>
                  <div className="finance-stats-grid">
                    <article className="finance-stat-card balance">
                      <div className="finance-stat-heading"><span>Saldo confirmado</span><Wallet size={19} /></div>
                      <strong>{money(balance)}</strong><small>Receitas menos despesas confirmadas</small>
                    </article>
                    <article className="finance-stat-card income">
                      <div className="finance-stat-heading"><span>Receitas</span><TrendingUp size={19} /></div>
                      <strong>{money(incomeTotal)}</strong><small>Entradas confirmadas</small>
                    </article>
                    <article className="finance-stat-card expense">
                      <div className="finance-stat-heading"><span>Despesas</span><TrendingDown size={19} /></div>
                      <strong>{money(expenseTotal)}</strong><small>Saídas confirmadas</small>
                    </article>
                    <article className="finance-stat-card pending">
                      <div className="finance-stat-heading"><span>Em aberto</span><Receipt size={19} /></div>
                      <strong>{money(pendingTotal)}</strong><small>Valores pendentes líquidos</small>
                    </article>
                  </div>

                  <div className="finance-content-grid">
                    <section className="finance-panel">
                      <div className="finance-panel-heading"><div><h3>Últimos lançamentos</h3><p>Movimentações recentes da sua conta</p></div><button className="text-button" onClick={() => setFinanceTab('Lançamentos')}>Ver todos</button></div>
                      {financeEntries.length ? <div className="finance-entry-list">{financeEntries.slice(0, 5).map((entry) => <div className="finance-entry-row" key={entry.id}><span className={`finance-entry-icon ${entry.type}`} >{entry.type === 'income' ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}</span><div className="finance-entry-info"><strong>{entry.description}</strong><small>{categoryName(entry.category_id)} · {formatDate(entry.entry_date)}</small></div><div className="finance-entry-value"><strong className={entry.type}>{entry.type === 'income' ? '+' : '−'} {money(entry.amount)}</strong><small>{entry.status === 'confirmed' ? 'Confirmado' : 'Pendente'}</small></div></div>)}</div> : <div className="empty-state"><Receipt size={25} /><strong>Nenhum lançamento ainda</strong><span>Adicione sua primeira receita ou despesa para começar.</span></div>}
                    </section>
                    <section className="finance-panel">
                      <div className="finance-panel-heading"><div><h3>Metas financeiras</h3><p>Acompanhe seus objetivos</p></div><button className="text-button" onClick={() => setFinanceTab('Metas')}>Gerenciar</button></div>
                      {financeGoals.length ? <div className="finance-goal-list">{financeGoals.slice(0, 4).map((goal) => { const percent = Math.min(100, Math.max(0, Number(goal.current_amount || 0) / Math.max(1, Number(goal.target_amount || 1)) * 100)); return <div className="finance-goal-item" key={goal.id}><div><strong>{goal.title}</strong><span>{money(goal.current_amount)} de {money(goal.target_amount)}</span></div><div className="finance-progress-track"><div className="finance-progress-fill" style={{ width: `${percent}%` }} /></div><small>{percent.toFixed(0)}% concluído</small></div>; })}</div> : <div className="empty-state"><PiggyBank size={25} /><strong>Crie sua primeira meta</strong><span>Planeje uma reserva, compra ou objetivo financeiro.</span></div>}
                    </section>
                  </div>
                  <div className="finance-work-summary"><BriefcaseBusiness size={22} /><div><strong>{money(workTotal)} em serviços registrados</strong><span>Valor calculado a partir das horas e valores por hora lançados.</span></div><button className="text-button" onClick={() => setFinanceTab('Trabalho')}>Ver trabalho</button></div>
                </>
              )}

              {financeTab === 'Lançamentos' && (
                <div className="finance-content-grid finance-content-grid-wide">
                  <section className="finance-panel">
                    <div className="finance-panel-heading"><div><h3>Novo lançamento</h3><p>Registre uma receita ou despesa</p></div></div>
                    <form className="finance-form" onSubmit={saveFinanceEntry}>
                      <div className="finance-type-switch"><button type="button" className={financeEntryForm.type === 'income' ? 'selected income' : ''} onClick={() => setFinanceEntryForm((f) => ({ ...f, type: 'income' }))}><TrendingUp size={16} /> Receita</button><button type="button" className={financeEntryForm.type === 'expense' ? 'selected expense' : ''} onClick={() => setFinanceEntryForm((f) => ({ ...f, type: 'expense' }))}><TrendingDown size={16} /> Despesa</button></div>
                      <label className="form-label">Descrição<input className="hub-input" value={financeEntryForm.description} onChange={(e) => setFinanceEntryForm((f) => ({ ...f, description: e.target.value }))} placeholder="Ex.: pagamento de parceria" required /></label>
                      <div className="form-grid"><label className="form-label">Valor (R$)<input className="hub-input" type="number" min="0.01" step="0.01" value={financeEntryForm.amount} onChange={(e) => setFinanceEntryForm((f) => ({ ...f, amount: e.target.value }))} placeholder="0,00" required /></label><label className="form-label">Data<input className="hub-input" type="date" value={financeEntryForm.entry_date} onChange={(e) => setFinanceEntryForm((f) => ({ ...f, entry_date: e.target.value }))} required /></label></div>
                      <div className="form-grid"><label className="form-label">Categoria<select className="hub-input" value={financeEntryForm.category_id} onChange={(e) => setFinanceEntryForm((f) => ({ ...f, category_id: e.target.value }))}><option value="">Sem categoria</option>{financeCategories.filter((c) => c.type === financeEntryForm.type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="form-label">Situação<select className="hub-input" value={financeEntryForm.status} onChange={(e) => setFinanceEntryForm((f) => ({ ...f, status: e.target.value }))}><option value="confirmed">Confirmado</option><option value="pending">Pendente</option></select></label></div>
                      <label className="form-label">Origem (opcional)<input className="hub-input" value={financeEntryForm.source} onChange={(e) => setFinanceEntryForm((f) => ({ ...f, source: e.target.value }))} placeholder="Ex.: YouTube, cliente, assinatura" /></label>
                      <label className="form-label">Observações<textarea className="hub-textarea" rows="2" value={financeEntryForm.notes} onChange={(e) => setFinanceEntryForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Detalhes adicionais..." /></label>
                      <button className="primary-button" type="submit" disabled={financeSaving}><Plus size={16} /> {financeSaving ? 'Salvando...' : 'Adicionar lançamento'}</button>
                    </form>
                    <div className="finance-category-box"><h4><FolderPlus size={16} /> Criar categoria</h4><form className="finance-category-form" onSubmit={saveFinanceCategory}><input className="hub-input" value={financeCategoryForm.name} onChange={(e) => setFinanceCategoryForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nome da categoria" /><select className="hub-input" value={financeCategoryForm.type} onChange={(e) => setFinanceCategoryForm((f) => ({ ...f, type: e.target.value }))}><option value="income">Receita</option><option value="expense">Despesa</option></select><button className="primary-button" type="submit" disabled={financeSaving}><Plus size={15} /></button></form>{financeCategories.length > 0 && <div className="finance-category-tags">{financeCategories.map((category) => <span key={category.id}>{category.name}</span>)}</div>}</div>
                  </section>
                  <section className="finance-panel">
                    <div className="finance-panel-heading"><div><h3>Histórico</h3><p>{financeEntries.length} lançamento(s) registrados</p></div></div>
                    {financeEntries.length ? <div className="finance-entry-list">{financeEntries.map((entry) => <div className="finance-entry-row" key={entry.id}><span className={`finance-entry-icon ${entry.type}`}>{entry.type === 'income' ? <ArrowUpRight size={17} /> : <ArrowDownRight size={17} />}</span><div className="finance-entry-info"><strong>{entry.description}</strong><small>{categoryName(entry.category_id)} · {formatDate(entry.entry_date)} · {entry.status === 'confirmed' ? 'Confirmado' : 'Pendente'}</small>{entry.source && <small>Origem: {entry.source}</small>}</div><div className="finance-entry-value"><strong className={entry.type}>{entry.type === 'income' ? '+' : '−'} {money(entry.amount)}</strong><button className="finance-delete-button" type="button" onClick={() => deleteFinanceEntry(entry.id)} title="Excluir lançamento"><Trash2 size={15} /></button></div></div>)}</div> : <div className="empty-state"><Receipt size={25} /><strong>Seu histórico está vazio</strong><span>Os lançamentos adicionados aparecerão aqui.</span></div>}
                  </section>
                </div>
              )}

              {financeTab === 'Metas' && (
                <div className="finance-content-grid finance-content-grid-wide">
                  <section className="finance-panel"><div className="finance-panel-heading"><div><h3>Nova meta financeira</h3><p>Defina quanto deseja guardar ou alcançar</p></div></div><form className="finance-form" onSubmit={saveFinanceGoal}><label className="form-label">Nome da meta<input className="hub-input" value={financeGoalForm.title} onChange={(e) => setFinanceGoalForm((f) => ({ ...f, title: e.target.value }))} placeholder="Ex.: comprar um novo computador" required /></label><div className="form-grid"><label className="form-label">Valor desejado (R$)<input className="hub-input" type="number" min="0.01" step="0.01" value={financeGoalForm.target_amount} onChange={(e) => setFinanceGoalForm((f) => ({ ...f, target_amount: e.target.value }))} required /></label><label className="form-label">Já guardado (R$)<input className="hub-input" type="number" min="0" step="0.01" value={financeGoalForm.current_amount} onChange={(e) => setFinanceGoalForm((f) => ({ ...f, current_amount: e.target.value }))} /></label></div><label className="form-label">Prazo (opcional)<input className="hub-input" type="date" value={financeGoalForm.deadline} onChange={(e) => setFinanceGoalForm((f) => ({ ...f, deadline: e.target.value }))} /></label><button className="primary-button" type="submit" disabled={financeSaving}><Plus size={16} /> Criar meta</button></form>
                    <form className="finance-progress-form" onSubmit={addFinanceGoalProgress}><h4>Registrar progresso</h4><select className="hub-input" value={financeProgressGoal} onChange={(e) => setFinanceProgressGoal(e.target.value)} required><option value="">Selecione uma meta</option>{financeGoals.map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}</select><div className="finance-category-form"><input className="hub-input" type="number" min="0.01" step="0.01" value={financeProgressValue} onChange={(e) => setFinanceProgressValue(e.target.value)} placeholder="Valor adicionado (R$)" required /><button className="primary-button" type="submit" disabled={financeSaving || !financeProgressGoal}>Adicionar</button></div></form></section>
                  <section className="finance-panel"><div className="finance-panel-heading"><div><h3>Suas metas</h3><p>Progresso dos seus objetivos</p></div></div>{financeGoals.length ? <div className="finance-goal-list">{financeGoals.map((goal) => { const percent = Math.min(100, Math.max(0, Number(goal.current_amount || 0) / Math.max(1, Number(goal.target_amount || 1)) * 100)); return <div className="finance-goal-item finance-goal-large" key={goal.id}><div><strong>{goal.title}</strong><span>{money(goal.current_amount)} / {money(goal.target_amount)}</span></div><div className="finance-progress-track"><div className="finance-progress-fill" style={{ width: `${percent}%` }} /></div><small>{percent.toFixed(0)}% concluído {goal.deadline ? `· Prazo: ${formatDate(goal.deadline)}` : ''}</small></div>; })}</div> : <div className="empty-state"><PiggyBank size={25} /><strong>Nenhuma meta cadastrada</strong><span>Crie uma meta para acompanhar seu progresso.</span></div>}</section>
                </div>
              )}

              {financeTab === 'Trabalho' && (
                <div className="finance-content-grid finance-content-grid-wide"><section className="finance-panel"><div className="finance-panel-heading"><div><h3>Registrar trabalho</h3><p>Calcule o valor do seu tempo e dos serviços</p></div></div><form className="finance-form" onSubmit={saveFinanceWorkLog}><label className="form-label">Projeto ou cliente<input className="hub-input" value={financeWorkForm.project_name} onChange={(e) => setFinanceWorkForm((f) => ({ ...f, project_name: e.target.value }))} placeholder="Ex.: edição de vídeo" required /></label><label className="form-label">Descrição<textarea className="hub-textarea" rows="2" value={financeWorkForm.description} onChange={(e) => setFinanceWorkForm((f) => ({ ...f, description: e.target.value }))} placeholder="O que foi realizado?" /></label><div className="form-grid"><label className="form-label">Horas trabalhadas<input className="hub-input" type="number" min="0.01" step="0.01" value={financeWorkForm.hours} onChange={(e) => setFinanceWorkForm((f) => ({ ...f, hours: e.target.value }))} required /></label><label className="form-label">Valor por hora (R$)<input className="hub-input" type="number" min="0" step="0.01" value={financeWorkForm.hourly_rate} onChange={(e) => setFinanceWorkForm((f) => ({ ...f, hourly_rate: e.target.value }))} /></label></div><label className="form-label">Data<input className="hub-input" type="date" value={financeWorkForm.work_date} onChange={(e) => setFinanceWorkForm((f) => ({ ...f, work_date: e.target.value }))} required /></label><div className="finance-calculated-total">Total calculado <strong>{money(Number(financeWorkForm.hours || 0) * Number(financeWorkForm.hourly_rate || 0))}</strong></div><button className="primary-button" type="submit" disabled={financeSaving}><Plus size={16} /> Registrar trabalho</button></form></section><section className="finance-panel"><div className="finance-panel-heading"><div><h3>Histórico de trabalho</h3><p>{financeWorkLogs.length} registro(s) · Total {money(workTotal)}</p></div></div>{financeWorkLogs.length ? <div className="finance-entry-list">{financeWorkLogs.map((item) => <div className="finance-entry-row" key={item.id}><span className="finance-entry-icon work"><BriefcaseBusiness size={17} /></span><div className="finance-entry-info"><strong>{item.project_name}</strong><small>{formatDate(item.work_date)} · {Number(item.hours).toLocaleString('pt-BR')}h × {money(item.hourly_rate)}/h</small>{item.description && <small>{item.description}</small>}</div><div className="finance-entry-value"><strong>{money(item.total_amount)}</strong></div></div>)}</div> : <div className="empty-state"><BriefcaseBusiness size={25} /><strong>Nenhum trabalho registrado</strong><span>Registre horas e valores para acompanhar seus serviços.</span></div>}</section></div>
              )}
            </>
          )}
        </section>
        <footer className="footer"><span>VICO HUB © 2026</span><span>Feito para criadores 💜</span></footer>
      </div>
    );
  };

  // =====================================================
  // PÁGINA CENTRAL DE PRODUÇÃO
  // =====================================================
  const renderProductionPage = () => {
    const currentBoard = productionBoards.find((board) => board.id === productionBoardId);
    const boardOwner = currentBoard?.user_id === authUserId;
    const boardTeam = teams.find((team) => team.id === currentBoard?.team_id);
    const memberRole = teamMembers.find((member) => member.user_id === authUserId)?.role || '';
    const normalizedRole = String(memberRole).trim().toLowerCase();
    const canSeeProductionColumn = (title) => {
      const normalized = (title || '').trim().toLowerCase();
      // O dono do time/quadro e o criador/chefe acompanham TODO o fluxo.
      const creatorOrChief = boardOwner || boardTeam?.owner_id === authUserId || ['creator', 'admin', 'owner', 'chief', 'chefe', 'criador'].includes(normalizedRole);
      if (creatorOrChief) return true;
      if (normalized === 'aguardando edição') return normalizedRole === 'editor';
      if (normalized === 'aguardando thumb') return normalizedRole === 'designer';
      if (normalized === 'aguardando publicação') return false;
      return false;
    };
    const canCreateContent = boardOwner || boardTeam?.owner_id === authUserId || ['creator', 'admin', 'owner', 'chief', 'chefe', 'criador'].includes(normalizedRole);
    // O criador/chefe acompanha e pode anexar tudo; cada função mantém seu próprio envio.
    const canUploadEditedVideo = canCreateContent || normalizedRole === 'editor';
    const canUploadThumbnail = canCreateContent || normalizedRole === 'designer';
    const stageOrder = ['Ideias', 'Aguardando gravação', 'Aguardando edição', 'Aguardando thumb', 'Aguardando publicação', 'Publicado'];
    const visibleColumns = productionColumns.filter((column) => canSeeProductionColumn(column.title)).sort((a, b) => stageOrder.indexOf(a.title) - stageOrder.indexOf(b.title));
    const stageId = (name) => productionColumns.find((column) => column.title === name)?.id;
    const nextAction = (task, column) => {
      if (column.title === 'Aguardando gravação' && (boardOwner || memberRole === 'creator') && (task.original_video_path || task.original_video_url)) return { label: 'Enviar para edição', target: 'Aguardando edição' };
      if (column.title === 'Aguardando edição' && memberRole === 'editor' && (task.edited_video_path || task.edited_video_url)) return { label: 'Edição concluída · enviar para thumb', target: 'Aguardando thumb' };
      if (column.title === 'Aguardando thumb' && memberRole === 'designer' && (task.thumbnail_path || task.thumbnail_url)) return { label: 'Thumbnail pronta · enviar para publicação', target: 'Aguardando publicação' };
      if (column.title === 'Aguardando publicação' && (boardOwner || memberRole === 'creator')) return { label: 'Marcar como publicado', target: 'Publicado' };
      return null;
    };

    return (
      <div className="dashboard production-page">
        <section className="section">
          <div className="section-heading production-heading">
            <div><h2>Central de Produção</h2><p>Do primeiro rascunho até o conteúdo publicado, cada etapa no seu lugar.</p></div>
            {productionBoards.length > 1 && <select className="hub-input production-board-select" value={productionBoardId} onChange={(event) => setProductionBoardId(event.target.value)} aria-label="Selecionar quadro">{productionBoards.map((board) => <option key={board.id} value={board.id}>{board.title}</option>)}</select>}
          </div>
          {productionError && <div className="finance-error" role="alert">{productionError}</div>}
          {canCreateContent && productionBoardId && (
            <details className="production-new-content">
              <summary><span><Plus size={17} /> Novo conteúdo</span><small>Adicione uma ideia ao fluxo de produção</small></summary>
              <form className="production-task-form" onSubmit={createProductionTask}>
                <label className="form-label">Título do conteúdo<input className="hub-input" value={productionTaskForm.title} onChange={(event) => setProductionTaskForm((form) => ({ ...form, title: event.target.value }))} placeholder="Ex.: Construí uma fábrica do zero" required /></label>
                <div className="form-grid production-select-grid">
                  <label className="form-label production-field-large">Plataforma<select className="hub-input" value={productionTaskForm.content_platform} onChange={(event) => setProductionTaskForm((form) => ({ ...form, content_platform: event.target.value, content_format: event.target.value === 'YouTube' ? 'Vídeo' : 'Reels' }))}><option>YouTube</option><option>Instagram</option><option>TikTok</option><option>Facebook</option><option>Twitch</option></select></label>
                  <label className="form-label production-field-large">Tipo de vídeo<select className="hub-input" value={productionTaskForm.content_format} onChange={(event) => setProductionTaskForm((form) => ({ ...form, content_format: event.target.value }))}><option>Vídeo</option><option>Short</option><option>Reels</option><option>Story</option><option>Live</option></select></label>
                </div>
                <label className="form-label production-field-large">Descrição (opcional)<textarea className="hub-textarea production-description-input" rows="2" value={productionTaskForm.description} onChange={(event) => setProductionTaskForm((form) => ({ ...form, description: event.target.value }))} placeholder="Contexto, objetivo ou observações do conteúdo..." /></label>
                <label className="form-label production-field-large">Roteiro<textarea className="hub-textarea production-script-input" rows="6" value={productionTaskForm.script_text} onChange={(event) => setProductionTaskForm((form) => ({ ...form, script_text: event.target.value }))} placeholder="Escreva ou cole o roteiro aqui. Ele acompanhará o conteúdo durante as etapas." /></label>
                <label className="form-label">Link do vídeo original (pode adicionar depois)<input className="hub-input" type="url" value={productionTaskForm.original_video_url} onChange={(event) => setProductionTaskForm((form) => ({ ...form, original_video_url: event.target.value }))} placeholder="https://..." /></label>
                <div className="production-form-actions"><button className="primary-button" type="submit"><Plus size={16} /> Adicionar às ideias</button></div>
              </form>
            </details>
          )}
          {productionLoading ? <div className="empty-state"><RefreshCw size={24} /><strong>Carregando produção...</strong></div> : !productionBoardId ? <div className="empty-state"><LayoutDashboard size={28} /><strong>A Central de Produção está sendo configurada</strong><span>Se você faz parte de uma equipe, peça ao chefe para vincular o quadro a ela.</span></div> : !visibleColumns.length ? <div className="empty-state"><ShieldCheck size={25} /><strong>Esta área não está disponível para sua função</strong><span>As etapas aparecem de acordo com as permissões da equipe.</span></div> : (
            <div className="production-board-grid">
              {visibleColumns.map((column) => {
                const columnTasks = productionTasks.filter((task) => task.column_id === column.id);
                return (
                  <section className={`production-column production-column-${column.position}`} key={column.id}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => { event.preventDefault(); const task = productionTasks.find((item) => item.id === (event.dataTransfer.getData('text/plain') || productionDraggedTaskId)); if (task && canSeeProductionColumn(column.title)) moveProductionTask(task, column.id); setProductionDraggedTaskId(''); }}>
                    <header><div><h3>{column.title}</h3><small>{column.title === 'Aguardando edição' ? 'Fila do editor' : column.title === 'Aguardando thumb' ? 'Fila do designer' : column.title === 'Aguardando publicação' ? 'Pronto para publicar' : 'Etapa de produção'}</small></div><span>{columnTasks.length}</span></header>
                    <div className="production-task-list">
                      {columnTasks.map((task) => {
                        const action = nextAction(task, column);
                        return (
                          <article className="production-task-card" key={task.id} draggable onClick={(event) => { if (event.target.closest('button,a,input,label,summary')) return; openProductionTaskDetails(task); }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') openProductionTaskDetails(task); }} role="button" tabIndex={0} aria-label={`Abrir conteúdo ${task.title}`} onDragStart={(event) => { event.dataTransfer.setData('text/plain', task.id); setProductionDraggedTaskId(task.id); }} onDragEnd={() => setProductionDraggedTaskId('')}>
                            <div className="production-task-top"><span className={`production-priority ${task.priority}`}>{({ low: 'Baixa', medium: 'Média', high: 'Alta' }[task.priority] || 'Normal')}</span><span className="production-content-format">{task.content_platform || 'YouTube'} · {task.content_format || 'Vídeo'}</span>{boardOwner && <button type="button" className="finance-delete-button" onClick={() => deleteProductionTask(task.id)} title="Excluir conteúdo"><Trash2 size={14} /></button>}</div>
                            <strong>{task.title}</strong>
                            {task.description && <p>{task.description}</p>}
                            {task.script_text && <details className="production-attachment"><summary><FileText size={14} /> Ver roteiro</summary><p>{task.script_text}</p></details>}
                            {task.original_video_url && <a className="production-file-link" href={task.original_video_url} target="_blank" rel="noreferrer"><Video size={14} /> Abrir vídeo original</a>}
                            {task.original_video_path && <button type="button" className="production-file-link production-file-button" onClick={() => openProductionFile(task.original_video_path)}><Video size={14} /> Abrir vídeo original anexado</button>}
                            {task.edited_video_url && <a className="production-file-link" href={task.edited_video_url} target="_blank" rel="noreferrer"><Video size={14} /> Abrir vídeo editado</a>}
                            {task.edited_video_path && <button type="button" className="production-file-link production-file-button" onClick={() => openProductionFile(task.edited_video_path)}><Video size={14} /> Abrir vídeo editado</button>}
                            {task.thumbnail_url && <a className="production-file-link" href={task.thumbnail_url} target="_blank" rel="noreferrer"><Eye size={14} /> Ver thumbnail</a>}
                            {task.thumbnail_path && <button type="button" className="production-file-link production-file-button" onClick={() => openProductionFile(task.thumbnail_path)}><Eye size={14} /> Ver thumbnail anexada</button>}
                            {column.title === 'Aguardando gravação' && (boardOwner || memberRole === 'creator') && <label className="production-upload-control"><Video size={14} /> Anexar vídeo gravado<input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => uploadProductionFile(task, 'original_video_path', event.target.files?.[0])} /></label>}
                            {column.title === 'Aguardando edição' && canUploadEditedVideo && <label className="production-upload-control"><Video size={14} /> Anexar vídeo editado<input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => uploadProductionFile(task, 'edited_video_path', event.target.files?.[0])} /></label>}
                            {column.title === 'Aguardando thumb' && canUploadThumbnail && <label className="production-upload-control"><Eye size={14} /> Anexar thumbnail<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => uploadProductionFile(task, 'thumbnail_path', event.target.files?.[0])} /></label>}
                            {task.published_url && <a className="production-file-link" href={task.published_url} target="_blank" rel="noreferrer"><ArrowUpRight size={14} /> Ver publicação</a>}
                            {column.title === 'Aguardando publicação' && (boardOwner || memberRole === 'creator') && <label className="form-label production-published-link">Link da publicação<input className="hub-input" type="url" defaultValue={task.published_url || ''} placeholder="Cole o link depois de publicar" onBlur={async (event) => { const value = event.target.value.trim() || null; if (value === task.published_url) return; const { error } = await supabase.from('kanban_tasks').update({ published_url: value, updated_at: new Date().toISOString() }).eq('id', task.id); if (error) setProductionError(error.message); else setProductionTasks((items) => items.map((item) => item.id === task.id ? { ...item, published_url: value } : item)); }} /></label>}
                            {task.due_date && <small>Prazo: {new Date(`${task.due_date}T12:00:00`).toLocaleDateString('pt-BR')}</small>}
                            {action && <button type="button" className="production-next-action" onClick={() => { const targetId = stageId(action.target); if (targetId) moveProductionTask(task, targetId); }}>{action.label}<ChevronRight size={15} /></button>}
                          </article>
                        );
                      })}
                      {!columnTasks.length && <p className="production-empty-column">Nenhum conteúdo nesta etapa.</p>}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
          {selectedProductionTask && (
            <div className="production-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedProductionTask(null); }}>
              <section className="production-task-modal" role="dialog" aria-modal="true" aria-label={`Conteúdo: ${selectedProductionTask.title}`}>
                <header className="production-modal-header">
                  <div><span className="production-modal-eyebrow">DETALHES DO CONTEÚDO</span><h2>{selectedProductionTask.title}</h2><p>{selectedProductionTask.content_platform || 'YouTube'} · {selectedProductionTask.content_format || 'Vídeo'} · {selectedProductionTask.production_status || 'Em produção'}</p></div>
                  <button type="button" className="production-modal-close" onClick={() => setSelectedProductionTask(null)} aria-label="Fechar"><X size={20} /></button>
                </header>
                <div className="production-modal-body">
                  <div className="production-modal-main">
                    <div className="production-video-preview">
                      {productionPreviewLoading ? <div className="production-preview-placeholder"><RefreshCw size={24} />Preparando vídeo...</div> : productionPreviewUrls.edited || productionPreviewUrls.original ? <video controls playsInline preload="metadata" src={productionPreviewUrls.edited || productionPreviewUrls.original}>Seu navegador não conseguiu reproduzir este vídeo.</video> : <div className="production-preview-placeholder"><Video size={30} /><strong>Nenhum vídeo anexado</strong><span>O vídeo aparecerá aqui quando for enviado.</span></div>}
                    </div>
                    {selectedProductionTask.description && <div className="production-modal-panel"><h3>Descrição</h3><p>{selectedProductionTask.description}</p></div>}
                    {selectedProductionTask.script_text && <div className="production-modal-panel"><h3><FileText size={16} /> Roteiro</h3><p className="production-modal-script">{selectedProductionTask.script_text}</p></div>}
                  </div>
                  <aside className="production-modal-sidebar">
                    <div className="production-modal-panel"><h3>Arquivos do conteúdo</h3>
                      {productionPreviewUrls.original && <a className="production-file-link" href={productionPreviewUrls.original} target="_blank" rel="noreferrer"><Video size={14} /> Vídeo original</a>}
                      {productionPreviewUrls.edited && <a className="production-file-link" href={productionPreviewUrls.edited} target="_blank" rel="noreferrer"><Video size={14} /> Vídeo editado</a>}
                      {productionPreviewUrls.thumbnail && <a className="production-file-link" href={productionPreviewUrls.thumbnail} target="_blank" rel="noreferrer"><Eye size={14} /> Abrir thumbnail</a>}
                      {productionPreviewUrls.thumbnail && <img className="production-modal-thumbnail" src={productionPreviewUrls.thumbnail} alt="Thumbnail do conteúdo" />}
                      {!productionPreviewUrls.original && !productionPreviewUrls.edited && !productionPreviewUrls.thumbnail && <p className="production-modal-muted">Nenhum arquivo anexado ainda.</p>}
                      {(canUploadEditedVideo || canUploadThumbnail) && <div className="production-modal-upload-actions">
                        {canUploadEditedVideo && <label className="production-upload-control"><Video size={14} /> {productionPreviewUrls.edited ? 'Trocar vídeo editado' : 'Anexar vídeo editado'}<input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => uploadProductionFile(selectedProductionTask, 'edited_video_path', event.target.files?.[0])} /></label>}
                        {canUploadThumbnail && <label className="production-upload-control"><Eye size={14} /> {productionPreviewUrls.thumbnail ? 'Trocar thumbnail' : 'Anexar thumbnail'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => uploadProductionFile(selectedProductionTask, 'thumbnail_path', event.target.files?.[0])} /></label>}
                      </div>}
                    </div>
                    <div className="production-modal-panel"><h3>Informações</h3><p><strong>Prioridade:</strong> {{ low: 'Baixa', medium: 'Média', high: 'Alta' }[selectedProductionTask.priority] || 'Normal'}</p><p><strong>Etapa:</strong> {selectedProductionTask.production_status || 'Em produção'}</p>{selectedProductionTask.due_date && <p><strong>Prazo:</strong> {new Date(`${selectedProductionTask.due_date}T12:00:00`).toLocaleDateString('pt-BR')}</p>}{selectedProductionTask.published_url && <a className="production-file-link" href={selectedProductionTask.published_url} target="_blank" rel="noreferrer"><ArrowUpRight size={14} /> Ver publicação</a>}</div>
                  </aside>
                </div>
              </section>
            </div>
          )}
        </section>
      </div>
    );
  };

  // =====================================================
  // PÁGINA GERENCIADOR DE EQUIPE
  // =====================================================
  const renderTeamPage = () => {
    const selectedTeam = teams.find((team) => team.id === selectedTeamId);
    const isOwner = selectedTeam?.owner_id === teamCurrentUserId;
    const currentMembership = teamMembers.find((member) => member.user_id === teamCurrentUserId);
    const canManageTeam = isOwner || currentMembership?.role === 'admin' || currentMembership?.role === 'owner';
    const activeInvites = teamInvites.filter((invite) => !invite.accepted_at && new Date(invite.expires_at).getTime() > Date.now());
    const expiredInvites = teamInvites.filter((invite) => !invite.accepted_at && new Date(invite.expires_at).getTime() <= Date.now());
    const tabs = ['Visão geral', 'Membros e convites', 'Projetos'];
    const roleLabel = (role) => ({ admin: 'Chefe / Administrador', owner: 'Proprietário', creator: 'Criador', editor: 'Editor', designer: 'Designer', viewer: 'Visualizador' }[role] || role);

    return (
      <div className="dashboard team-page">
        <section className="section">
          <div className="section-heading team-page-heading">
            <div>
              <h2>Gerenciador de Equipe</h2>
              <p>Reúna colaboradores e organize os projetos do seu time em um só lugar.</p>
            </div>
            {teams.length > 0 && (
              <select className="hub-input team-selector" value={selectedTeamId} onChange={(event) => setSelectedTeamId(event.target.value)} aria-label="Selecionar equipe">
                {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
            )}
          </div>

          {teamError && <div className="finance-error" role="alert">{teamError}</div>}

          <div className="team-create-panel">
            <div className="team-panel-heading">
              <span className="team-panel-icon"><Building2 size={20} /></span>
              <div><h3>Criar uma equipe</h3><p>Comece um espaço de trabalho para seus colaboradores.</p></div>
            </div>
            <form className="team-create-form" onSubmit={createTeam}>
              <label className="form-label">Nome da equipe<input className="hub-input" value={teamForm.name} onChange={(event) => setTeamForm((form) => ({ ...form, name: event.target.value }))} placeholder="Ex.: Equipe Vico Hub" maxLength={80} required /></label>
              <label className="form-label">Descrição (opcional)<input className="hub-input" value={teamForm.description} onChange={(event) => setTeamForm((form) => ({ ...form, description: event.target.value }))} placeholder="O que essa equipe vai produzir?" maxLength={240} /></label>
              <button className="primary-button" type="submit" disabled={teamSaving}><Plus size={16} /> Criar equipe</button>
            </form>
          </div>

          {teamLoading ? (
            <div className="empty-state"><RefreshCw size={24} /><strong>Carregando equipe...</strong><span>Estamos buscando os membros, convites e projetos.</span></div>
          ) : !teams.length ? (
            <div className="empty-state team-empty"><Users size={28} /><strong>Você ainda não tem uma equipe</strong><span>Crie sua primeira equipe acima para começar a organizar colaboradores e projetos.</span></div>
          ) : selectedTeam ? (
            <>
              <div className="team-summary-card">
                <div className="team-summary-icon"><Users size={25} /></div>
                <div className="team-summary-info"><span>ESPAÇO DE TRABALHO</span><h3>{selectedTeam.name}</h3><p>{selectedTeam.description || 'Sem descrição cadastrada.'}</p></div>
                <div className="team-summary-count"><strong>{teamMembers.length || (isOwner ? 1 : 0)}</strong><span>membro(s)</span></div>
              </div>

              <div className="team-tabs" role="tablist" aria-label="Seções da equipe">
                {tabs.map((tab) => <button type="button" key={tab} role="tab" aria-selected={teamTab === tab} className={`team-tab ${teamTab === tab ? 'active' : ''}`} onClick={() => setTeamTab(tab)}>{tab}</button>)}
              </div>

              {teamTab === 'Visão geral' && (
                <div className="team-overview-grid">
                  <article className="team-info-card"><span className="team-info-icon"><CircleUserRound size={19} /></span><strong>{teamMembers.length || (isOwner ? 1 : 0)}</strong><h4>Membros</h4><p>Pessoas registradas nesta equipe.</p></article>
                  <article className="team-info-card"><span className="team-info-icon"><Mail size={19} /></span><strong>{activeInvites.length}</strong><h4>Convites pendentes</h4><p>Convites ainda dentro do prazo de validade.</p></article>
                  <article className="team-info-card"><span className="team-info-icon"><FolderKanban size={19} /></span><strong>{teamProjects.length}</strong><h4>Projetos</h4><p>Projetos vinculados a esta equipe.</p></article>
                  <article className="team-info-card"><span className="team-info-icon"><ShieldCheck size={19} /></span><strong>{canManageTeam ? 'Acesso administrativo' : 'Acesso de membro'}</strong><h4>Seu nível de acesso</h4><p>{canManageTeam ? 'Você pode administrar a equipe.' : 'Você participa desta equipe.'}</p></article>
                </div>
              )}

              {teamTab === 'Membros e convites' && (
                <div className="team-content-grid">
                  <section className="team-panel">
                    <div className="team-panel-heading"><span className="team-panel-icon"><UserPlus size={20} /></span><div><h3>Convidar colaborador</h3><p>Registre um convite para alguém participar da equipe.</p></div></div>
                    {canManageTeam ? (
                      <form className="team-form" onSubmit={createTeamInvite}>
                        <label className="form-label">E-mail do colaborador<input className="hub-input" type="email" value={teamInviteForm.email} onChange={(event) => setTeamInviteForm((form) => ({ ...form, email: event.target.value }))} placeholder="colaborador@email.com" required /></label>
                        <label className="form-label">Permissão<select className="hub-input" value={teamInviteForm.role} onChange={(event) => setTeamInviteForm((form) => ({ ...form, role: event.target.value }))}><option value="creator">Criador — acompanha e administra conteúdos</option><option value="editor">Editor — recebe conteúdos para edição</option><option value="designer">Designer — cria thumbnails</option><option value="viewer">Visualizador — somente consulta</option><option value="admin">Chefe / Administrador — gerencia a equipe</option></select></label>
                        <button className="primary-button" type="submit" disabled={teamSaving}><Mail size={16} /> Registrar convite</button>
                        <p className="helper-text">O convite fica registrado por 7 dias. O envio automático de e-mail e a aceitação pelo link ainda precisam de uma função segura no servidor.</p>
                      </form>
                    ) : <div className="team-permission-note"><ShieldCheck size={18} /> Apenas o proprietário ou um administrador pode convidar pessoas.</div>}
                  </section>
                  <section className="team-panel">
                    <div className="team-panel-heading"><div><h3>Membros da equipe</h3><p>Contas vinculadas a este espaço de trabalho.</p></div><span className="team-count-pill">{teamMembers.length}</span></div>
                    <div className="team-list">
                      {isOwner && !teamMembers.some((member) => member.user_id === teamCurrentUserId) && <div className="team-person-row"><span className="team-person-avatar"><Crown size={17} /></span><div className="team-person-info"><strong>Você · Proprietário</strong><small>Conta proprietária da equipe</small></div><span className="team-role-pill admin">Proprietário</span></div>}
                      {teamMembers.map((member) => <div className="team-person-row" key={member.id}><span className="team-person-avatar"><CircleUserRound size={18} /></span><div className="team-person-info"><strong>{member.user_id === teamCurrentUserId ? 'Você' : `Membro ${member.user_id.slice(0, 8)}`}</strong><small>Entrou em {member.joined_at ? new Date(member.joined_at).toLocaleDateString('pt-BR') : 'data não informada'}</small></div>{canManageTeam ? <select className="hub-input team-member-role-select" value={member.role} onChange={(event) => updateTeamMemberRole(member.id, event.target.value)} disabled={teamSaving || member.user_id === teamCurrentUserId} aria-label={`Função de ${member.user_id.slice(0, 8)}`}><option value="creator">Criador</option><option value="editor">Editor</option><option value="designer">Designer</option><option value="viewer">Visualizador</option><option value="admin">Chefe / Administrador</option></select> : <span className={`team-role-pill ${member.role === 'admin' ? 'admin' : ''}`}>{roleLabel(member.role)}</span>}</div>)}
                      {!teamMembers.length && !isOwner && <div className="empty-state"><Users size={22} /><strong>Nenhum membro visível</strong><span>Os membros aparecerão aqui quando estiverem vinculados à equipe.</span></div>}
                    </div>
                    <div className="team-invite-list-heading"><h4>Convites registrados</h4><span>{activeInvites.length} pendente(s)</span></div>
                    {teamInvites.length ? <div className="team-list">{teamInvites.map((invite) => { const expired = !invite.accepted_at && new Date(invite.expires_at).getTime() <= Date.now(); return <div className="team-invite-row" key={invite.id}><span className="team-person-avatar"><Mail size={17} /></span><div className="team-person-info"><strong>{invite.email}</strong><small>{roleLabel(invite.role)} · expira em {new Date(invite.expires_at).toLocaleDateString('pt-BR')}</small></div><span className={`team-role-pill ${invite.accepted_at ? 'accepted' : expired ? 'expired' : ''}`}>{invite.accepted_at ? 'Aceito' : expired ? 'Expirado' : 'Pendente'}</span></div>; })}</div> : <p className="team-muted-note">Nenhum convite registrado ainda.</p>}
                  </section>
                </div>
              )}

              {teamTab === 'Projetos' && (
                <div className="team-content-grid">
                  <section className="team-panel">
                    <div className="team-panel-heading"><span className="team-panel-icon"><FolderKanban size={20} /></span><div><h3>Novo projeto</h3><p>Organize uma frente de trabalho da equipe.</p></div></div>
                    <form className="team-form" onSubmit={createTeamProject}>
                      <label className="form-label">Nome do projeto<input className="hub-input" value={teamProjectForm.name} onChange={(event) => setTeamProjectForm((form) => ({ ...form, name: event.target.value }))} placeholder="Ex.: Produção de vídeos" maxLength={100} required /></label>
                      <label className="form-label">Descrição<textarea className="hub-textarea" rows="3" value={teamProjectForm.description} onChange={(event) => setTeamProjectForm((form) => ({ ...form, description: event.target.value }))} placeholder="Descreva o objetivo deste projeto..." /></label>
                      <button className="primary-button" type="submit" disabled={teamSaving || !canManageTeam}><Plus size={16} /> Criar projeto</button>
                      {!canManageTeam && <p className="helper-text">Somente administradores podem criar projetos nesta versão.</p>}
                    </form>
                  </section>
                  <section className="team-panel">
                    <div className="team-panel-heading"><div><h3>Projetos da equipe</h3><p>{teamProjects.length} projeto(s) cadastrado(s).</p></div></div>
                    {teamProjects.length ? <div className="team-project-list">{teamProjects.map((project) => <article className="team-project-card" key={project.id}><span className="team-project-icon"><FolderKanban size={19} /></span><div><strong>{project.name}</strong><p>{project.description || 'Sem descrição.'}</p><small>{project.status === 'active' ? 'Em andamento' : project.status}</small></div></article>)}</div> : <div className="empty-state"><FolderKanban size={24} /><strong>Nenhum projeto cadastrado</strong><span>Crie o primeiro projeto para organizar as atividades da equipe.</span></div>}
                  </section>
                </div>
              )}
            </>
          ) : null}
        </section>
        <footer className="footer"><span>VICO HUB © 2026</span><span>Feito para criadores 💜</span></footer>
      </div>
    );
  };

  // =====================================================
  // NAVEGAÇÃO
  // =====================================================

  const renderActivePage = () => {
    switch (activePage) {
      case 'Visão geral':
        return renderOverview();

      case 'Minhas plataformas':
        return renderPlatformsPage();

      case 'Publicações':
        return renderPublicationsPage();

      case 'Calendário':
        return renderCalendarPage();

      case 'Agendamentos':
        return renderSchedulePage();

      case 'Analytics':
        return renderAnalyticsPage();

      case 'Metas':
        return <GoalsPage />;

      case 'Financeiro':
        return isFinanceOwner ? renderFinancePage() : renderOverview();

      case 'Gerenciador de equipe':
        return renderTeamPage();

      case 'Central de Produção':
        return renderProductionPage();

      case 'Central de lives':
        return renderLivesPage();

      case 'Vico AI':
        return renderAiPage();

      case 'Configurações':
        return renderSettingsPage();

      default:
        return renderOverview();
    }
  };

  // =====================================================
  // INTERFACE PRINCIPAL
  // =====================================================

  return (
    <div
      className={`app ${
        theme === 'Claro' ? 'light-theme' : ''
      } ${density.toLowerCase()}-density`}
    >
      <aside
        className={`sidebar ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}
        style={{
          width: sidebarCollapsed ? 82 : 250,
          minWidth: sidebarCollapsed ? 82 : 250,
          transition: 'width 0.2s ease, min-width 0.2s ease',
        }}
      >
        <div className="brand">
          <div className="brand-icon">V</div>

          {!sidebarCollapsed && (
            <div>
              <h2>VICO HUB</h2>
              <span>CREATOR PLATFORM</span>
            </div>
          )}
        </div>

        <button
          type="button"
          className="nav-item"
          title={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}
          onClick={() => setSidebarCollapsed((value) => !value)}
          style={{
            justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
            marginBottom: 12,
          }}
        >
          {sidebarCollapsed ? (
            <ChevronRight size={19} />
          ) : (
            <ChevronRight size={19} style={{ transform: 'rotate(180deg)' }} />
          )}
          {!sidebarCollapsed && 'Recolher menu'}
        </button>

        {!sidebarCollapsed && <div className="menu-label">MENU PRINCIPAL</div>}

        <nav className="navigation">
          {navigation.filter((item) => !item.ownerOnly || isFinanceOwner).map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? 'active' : ''
                }`}
                onClick={() => changePage(item.name)}
                title={sidebarCollapsed ? item.name : undefined}
                style={{
                  justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                }}
              >
                <Icon className="nav-icon" size={19} />

                {!sidebarCollapsed && item.name}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div
            className="profile"
            style={{
              justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
            }}
          >
            <div className="profile-avatar">V</div>

            {!sidebarCollapsed && (
              <div>
                <strong>Vico1513</strong>
                <span>Criador de conteúdo</span>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="main-content" style={{ flex: 1, minWidth: 0 }}>
        <header className="topbar">
          <div className="breadcrumb">
            <span>Vico Hub</span>

            <ChevronRight size={15} />

            <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <div className="notification-wrap">
              <button
                className="icon-button"
                aria-label="Notificações"
                onClick={() => setNotificationOpen((open) => !open)}
              >
                <Bell size={19} />

                {(scheduledPosts.length > 0 && !notificationRead || productionNotifications.length > 0) && (
                  <span className="notification-dot" />
                )}
              </button>

              {notificationOpen && (
                <div className="notification-popover">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <strong>Notificações</strong>
                    {scheduledPosts.length > 0 && notificationRead && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: '#4ade80',
                          background: 'rgba(74, 222, 128, 0.12)',
                          border: '1px solid rgba(74, 222, 128, 0.25)',
                          borderRadius: 999,
                          padding: '4px 8px',
                        }}
                      >
                        Lido
                      </span>
                    )}
                  </div>

                  {productionNotifications.length > 0 && (
                    <div style={{ display: 'grid', gap: 8, marginTop: 12, maxHeight: 220, overflowY: 'auto' }}>
                      <p style={{ margin: 0, fontSize: 12, opacity: 0.75 }}>Atualizações da produção:</p>
                      {productionNotifications.map((notification) => (
                        <button key={notification.id} type="button" onClick={() => openProductionNotification(notification)} style={{ display: 'grid', gap: 4, width: '100%', padding: '10px 12px', textAlign: 'left', color: 'inherit', background: 'rgba(168,85,247,.10)', border: '1px solid rgba(192,132,252,.2)', borderRadius: 10, cursor: 'pointer' }}>
                          <strong style={{ fontSize: 12 }}>{notification.stage}</strong>
                          <span style={{ fontSize: 11, opacity: .75 }}>{notification.message}</span>
                          <small style={{ fontSize: 10, opacity: .55 }}>{new Date(notification.created_at).toLocaleString('pt-BR')}</small>
                        </button>
                      ))}
                    </div>
                  )}

                  {scheduledPosts.length > 0 ? (
                    <div
                      style={{
                        display: 'grid',
                        gap: 10,
                        marginTop: 12,
                        maxHeight: 260,
                        overflowY: 'auto',
                      }}
                    >
                      <p style={{ margin: 0, fontSize: 12, opacity: 0.75 }}>
                        Você tem {scheduledPosts.length} agendamento(s):
                      </p>
                      {scheduledPosts
                        .slice()
                        .sort((a, b) =>
                          `${a.date} ${a.time}`.localeCompare(
                            `${b.date} ${b.time}`
                          )
                        )
                        .map((post) => (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => {
                              setNotificationOpen(false);
                              changePage('Publicações');
                              editPost(post);
                            }}
                            style={{
                              display: 'grid',
                              gap: 4,
                              width: '100%',
                              padding: '10px 12px',
                              textAlign: 'left',
                              color: 'inherit',
                              background: 'rgba(168, 85, 247, 0.10)',
                              border: '1px solid rgba(192, 132, 252, 0.18)',
                              borderRadius: 10,
                              cursor: 'pointer',
                            }}
                          >
                            <strong style={{ fontSize: 12 }}>
                              {post.title}
                            </strong>
                            <span style={{ fontSize: 11, opacity: 0.72 }}>
                              {post.platform} ·{' '}
                              {post.date
                                ? new Date(
                                    `${post.date}T00:00:00`
                                  ).toLocaleDateString('pt-BR')
                                : 'Data não definida'}{' '}
                              às {post.time || '18:00'}
                            </span>
                          </button>
                        ))}
                    </div>
                  ) : (
                    <p style={{ margin: '10px 0 0' }}>
                      {productionNotifications.length ? 'Nenhum agendamento por enquanto.' : 'Nenhuma notificação por enquanto.'}
                    </p>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      marginTop: 12,
                    }}
                  >
                    {(scheduledPosts.length > 0 && !notificationRead || productionNotifications.length > 0) && (
                      <button
                        className="text-button"
                        onClick={async () => { setNotificationRead(true); if (productionNotifications.length) { await supabase.from('production_notifications').update({ read_at: new Date().toISOString() }).eq('recipient_id', authUserId).is('read_at', null); setProductionNotifications([]); } }}
                      >
                        Marcar como lido
                      </button>
                    )}
                    <button
                      className="text-button"
                      onClick={() => setNotificationOpen(false)}
                      style={{ marginLeft: 'auto' }}
                    >
                      Fechar
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="top-avatar">V</div>
          </div>
        </header>

        {dueReminders.length > 0 && (
          <section
            aria-label="Lembretes de agendamento"
            style={{
              display: 'grid',
              gap: 12,
              margin: '18px 24px 0',
              padding: 16,
              borderRadius: 18,
              border: '1px solid rgba(192, 132, 252, 0.32)',
              background: theme === 'Claro' ? '#f5effb' : 'linear-gradient(135deg, rgba(88, 28, 135, 0.30), rgba(27, 16, 41, 0.96))',
              color: theme === 'Claro' ? '#241532' : '#f5edff',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ display: 'grid', placeItems: 'center', width: 38, height: 38, borderRadius: 12, background: 'rgba(168, 85, 247, 0.16)', color: '#c084fc' }}>
                <Bell size={19} />
              </span>
              <div style={{ minWidth: 0 }}>
                <strong>{dueReminders.length === 1 ? 'Lembrete de agendamento' : `${dueReminders.length} lembretes de agendamento`}</strong>
                <div style={{ fontSize: 12, opacity: 0.72 }}>Confirme cada item quando concluir.</div>
              </div>
            </div>
            {dueReminders.map((post) => (
              <div key={post.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, padding: 12, borderRadius: 13, background: theme === 'Claro' ? '#ffffff' : 'rgba(255,255,255,0.055)', border: '1px solid rgba(192,132,252,0.16)' }}>
                <div style={{ display: 'grid', gap: 4, minWidth: 0, flex: '1 1 180px' }}>
                  <strong style={{ overflowWrap: 'anywhere' }}>{post.title}</strong>
                  <span style={{ fontSize: 12, opacity: 0.72 }}>{post.platform} · {post.date} às {post.time}</span>
                </div>
                <button type="button" className="primary-button" onClick={() => confirmScheduleReminder(post.id)} style={{ flex: '0 1 auto', whiteSpace: 'nowrap' }}>
                  <CheckCircle2 size={16} /> Confirmar
                </button>
              </div>
            ))}
          </section>
        )}

        {renderActivePage()}
      </main>

      {deleteConfirmation && (
        <div
          role="presentation"
          onClick={() => setDeleteConfirmation(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1001,
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            background: 'rgba(5, 3, 12, 0.76)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-confirmation-title"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: 'min(100%, 440px)',
              boxSizing: 'border-box',
              padding: 26,
              borderRadius: 22,
              border: '1px solid rgba(192, 132, 252, 0.28)',
              background: theme === 'Claro' ? '#ffffff' : '#1b1029',
              color: theme === 'Claro' ? '#241532' : '#f5edff',
              boxShadow: '0 24px 80px rgba(0, 0, 0, 0.45)',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 15,
                display: 'grid',
                placeItems: 'center',
                marginBottom: 18,
                color: '#c084fc',
                background: 'rgba(168, 85, 247, 0.15)',
              }}
            >
              <Trash2 size={24} />
            </div>

            <h2
              id="delete-confirmation-title"
              style={{ margin: '0 0 9px', fontSize: 21 }}
            >
              Confirmar exclusão
            </h2>

            <p style={{ margin: '0 0 20px', lineHeight: 1.6, opacity: 0.78 }}>
              Tem certeza de que deseja excluir {deleteConfirmation.name}? Essa
              ação não poderá ser desfeita.
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
                width: '100%',
                boxSizing: 'border-box',
                marginTop: 22,
              }}
            >
              <button
                type="button"
                className="primary-button"
                onClick={confirmDelete}
                style={{
                  minWidth: 0,
                  padding: '12px 22px',
                  flex: '1 1 150px',
                }}
              >
                Confirmar exclusão
              </button>

              <button
                type="button"
                className="connect-button"
                onClick={() => setDeleteConfirmation(null)}
                style={{
                  minWidth: 0,
                  padding: '10px 16px',
                  flex: '0 1 100px',
                }}
              >
                Cancelar
              </button>
            </div>
          </section>
        </div>
      )}

      {platformConfirmation && (
        <div
          role="presentation"
          onClick={() => {
            setPlatformConfirmation(null);
            setPlatformConfirmationChecked(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            background: 'rgba(5, 3, 12, 0.76)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="platform-confirmation-title"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: 'min(100%, 440px)',
              padding: 26,
              borderRadius: 22,
              border: '1px solid rgba(192, 132, 252, 0.28)',
              background: theme === 'Claro' ? '#ffffff' : '#1b1029',
              color: theme === 'Claro' ? '#241532' : '#f5edff',
              boxShadow: '0 24px 80px rgba(0, 0, 0, 0.45)',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 15,
                display: 'grid',
                placeItems: 'center',
                marginBottom: 18,
                color: '#c084fc',
                background: 'rgba(168, 85, 247, 0.15)',
              }}
            >
              <CheckCircle2 size={25} />
            </div>

            <h2
              id="platform-confirmation-title"
              style={{ margin: '0 0 9px', fontSize: 21 }}
            >
              {platformConfirmation.action === 'disconnect'
                ? 'Confirmar desconexão'
                : 'Confirmar conexão'}
            </h2>

            <p style={{ margin: '0 0 20px', lineHeight: 1.6, opacity: 0.78 }}>
              {platformConfirmation.action === 'disconnect'
                ? `Você está prestes a desconectar ${platformConfirmation.name} do Vico Hub. Será necessário autorizar a conta novamente para usar a integração.`
                : `Você será redirecionado para a página oficial de ${platformConfirmation.name} para autorizar a conexão com o Vico Hub.`}
            </p>

            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 11,
                padding: 14,
                borderRadius: 13,
                background:
                  theme === 'Claro' ? '#f3edfa' : 'rgba(255, 255, 255, 0.055)',
                cursor: 'pointer',
                lineHeight: 1.45,
                fontSize: 13,
              }}
            >
              <input
                type="checkbox"
                checked={platformConfirmationChecked}
                onChange={(event) =>
                  setPlatformConfirmationChecked(event.target.checked)
                }
                style={{
                  width: 17,
                  height: 17,
                  marginTop: 1,
                  accentColor: '#a855f7',
                  flexShrink: 0,
                }}
              />
              <span>
                {platformConfirmation.action === 'disconnect'
                  ? `Confirmo que desejo desconectar ${platformConfirmation.name}.`
                  : `Confirmo que desejo continuar e autorizar ${platformConfirmation.name} no Vico Hub.`}
              </span>
            </label>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 10,
                marginTop: 22,
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="primary-button"
                disabled={!platformConfirmationChecked}
                onClick={confirmPlatformAction}
                style={{
                  minWidth: 155,
                  padding: '13px 24px',
                  flex: '1 1 155px',
                  fontSize: 14,
                  fontWeight: 700,
                  opacity: platformConfirmationChecked ? 1 : 0.5,
                  cursor: platformConfirmationChecked
                    ? 'pointer'
                    : 'not-allowed',
                }}
              >
                {platformConfirmation.action === 'disconnect'
                  ? 'Desconectar'
                  : 'Continuar'}
              </button>

              <button
                type="button"
                className="connect-button"
                onClick={() => {
                  setPlatformConfirmation(null);
                  setPlatformConfirmationChecked(false);
                }}
                style={{
                  minWidth: 82,
                  padding: '9px 13px',
                  flex: '0 0 auto',
                  fontSize: 12,
                }}
              >
                Cancelar
              </button>
            </div>
          </section>
        </div>
      )}

      {financePinModalOpen && activePage === 'Financeiro' && !financeTrustedIp && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'grid', placeItems: 'center', padding: 20, background: 'rgba(5,3,10,.78)', backdropFilter: 'blur(8px)' }} onMouseDown={(event) => { if (event.target === event.currentTarget && !financePinBusy) setFinancePinModalOpen(false); }}>
          <form onSubmit={(event) => { event.preventDefault(); unlockFinance(); }} style={{ width: 'min(100%, 390px)', padding: 26, borderRadius: 22, border: '1px solid rgba(168,85,247,.32)', background: theme === 'Claro' ? '#fff' : '#1b1228', boxShadow: '0 24px 80px rgba(0,0,0,.45)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div style={{ width: 46, height: 46, display: 'grid', placeItems: 'center', borderRadius: 15, color: '#c084fc', background: 'rgba(168,85,247,.15)' }}><ShieldCheck size={23} /></div>
              <button type="button" className="icon-button" onClick={() => setFinancePinModalOpen(false)} aria-label="Fechar"><X size={18} /></button>
            </div>
            <h3 style={{ margin: '0 0 7px' }}>{financePinConfigured ? 'Desbloquear Financeiro' : 'Crie seu PIN de segurança'}</h3>
            <p style={{ margin: '0 0 20px', color: 'var(--muted, #a99bb8)', fontSize: 13, lineHeight: 1.55 }}>{financePinConfigured ? 'Digite seu PIN de 4 números para revelar suas informações.' : 'Escolha um PIN de 4 números. Ele será protegido no servidor e não ficará salvo no navegador.'}</p>
            <input autoFocus inputMode="numeric" type="password" pattern="[0-9]{4}" maxLength={4} value={financePinValue} onChange={(event) => setFinancePinValue(event.target.value.replace(/\D/g, '').slice(0,4))} placeholder="••••" aria-label="PIN de 4 dígitos" style={{ width: '100%', height: 54, textAlign: 'center', letterSpacing: 14, fontSize: 24, borderRadius: 13, border: '1px solid rgba(168,85,247,.35)', background: 'rgba(10,6,18,.45)', color: 'inherit', outline: 'none' }} />
            {financePinError && <p style={{ color: '#f87171', fontSize: 12, margin: '10px 0 0' }}>{financePinError}</p>}
            <button type="submit" disabled={financePinValue.length !== 4 || financePinBusy} className="primary-button" style={{ width: '100%', marginTop: 18, opacity: financePinValue.length !== 4 || financePinBusy ? .55 : 1 }}>{financePinBusy ? 'Validando...' : financePinConfigured ? 'Desbloquear' : 'Salvar PIN e desbloquear'}</button>
          </form>
        </div>
      )}

      {platformNotice && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            right: 22,
            bottom: 22,
            zIndex: 1100,
            width: 'min(calc(100% - 44px), 390px)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            padding: '15px 16px',
            borderRadius: 15,
            border: `1px solid ${
              platformNotice.type === 'success'
                ? 'rgba(74, 222, 128, 0.35)'
                : 'rgba(248, 113, 113, 0.4)'
            }`,
            background: theme === 'Claro' ? '#ffffff' : '#21152f',
            color: theme === 'Claro' ? '#241532' : '#f5edff',
            boxShadow: '0 14px 45px rgba(0, 0, 0, 0.3)',
          }}
        >
          <CheckCircle2
            size={20}
            color={platformNotice.type === 'success' ? '#4ade80' : '#f87171'}
            style={{ flexShrink: 0, marginTop: 1 }}
          />
          <span style={{ flex: 1, fontSize: 13, lineHeight: 1.5 }}>
            {platformNotice.message}
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label="Fechar aviso"
            onClick={() => setPlatformNotice(null)}
          >
            <X size={16} />
          </button>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 3,
              overflow: 'hidden',
              borderRadius: '0 0 15px 15px',
              background: 'rgba(192, 132, 252, 0.16)',
            }}
          >
            <div
              style={{
                width: `${noticeProgress}%`,
                height: '100%',
                background:
                  platformNotice.type === 'success' ? '#4ade80' : '#c084fc',
                transition:
                  noticeProgress === 0 ? 'width 3.96s linear' : 'none',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
