
import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import {
  LogIn,
  UserPlus,
  LogOut,
  Sparkles,
  Mail,
  Lock,
  User,
} from 'lucide-react';
import './auth.css';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

useEffect(() => {
  let mounted = true;

  console.log('[VICO AUTH] Iniciando autenticação...');

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, currentSession) => {
    console.log('[VICO AUTH] Evento:', event);
    console.log('[VICO AUTH] Sessão recebida:', !!currentSession);

    if (mounted) {
      setSession(currentSession);
      setLoading(false);
    }
  });

  supabase.auth.getSession()
    .then(({ data, error }) => {
      console.log('[VICO AUTH] Verificação da sessão');
      console.log('[VICO AUTH] Existe sessão:', !!data.session);
      console.log('[VICO AUTH] Erro:', error?.message || 'Nenhum');

      if (!mounted) return;

      if (error) {
        setError('Não foi possível verificar sua sessão.');
      } else {
        setSession(data.session);
      }

      setLoading(false);
    })
    .catch((err) => {
      console.error('[VICO AUTH] Falha ao recuperar sessão:', err);

      if (mounted) {
        setError('Falha ao recuperar sua sessão.');
        setLoading(false);
      }
    });

  return () => {
    mounted = false;
    subscription.unsubscribe();
  };
}, []);
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return;

      if (sessionError) {
        setError('Não foi possível verificar sua sessão.');
      } else {
        setSession(data.session);
      }

      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleGoogleLogin = async () => {
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + window.location.pathname,
        },
      });

      if (error) throw error;
    } catch (err) {
      setError(err.message || 'Não foi possível entrar com o Google.');
      setBusy(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!email.trim() || !password) {
      setError('Preencha o e-mail e a senha.');
      return;
    }

    if (mode === 'signup' && !username.trim()) {
      setError('Digite um nome de usuário.');
      return;
    }

    if (mode === 'signup' && password.length < 6) {
      setError('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }

    setBusy(true);

    try {
      if (mode === 'signup') {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              username: username.trim(),
            },
          },
        });

        if (signupError) throw signupError;

        if (data.session) {
          setSession(data.session);
          setEmail('');
          setPassword('');
          setUsername('');
        } else {
          setMessage(
            'Cadastro criado! Confira sua caixa de entrada para confirmar o e-mail antes de entrar.'
          );
          setMode('login');
          setPassword('');
        }
      } else {
        const { data, error: loginError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (loginError) throw loginError;

        setSession(data.session);
        setEmail('');
        setPassword('');
      }
    } catch (err) {
      setError(
        err.message || 'Não foi possível concluir a operação. Tente novamente.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setError('');

    const { error: signoutError } = await supabase.auth.signOut();

    if (signoutError) {
      setError('Não foi possível sair da conta. Tente novamente.');
      return;
    }

    setEmail('');
    setPassword('');
    setUsername('');
    setMode('login');
    setMessage('');
    setSession(null);
  };

  if (loading) {
    return (
      <div className="auth-loading">
        <div className="auth-brand-icon">V</div>
        <strong>VICO HUB</strong>
        <span>Carregando sua conta...</span>
      </div>
    );
  }

  if (!session) {
    return (
      <main className="auth-screen">
        <section className="auth-card">
          <div className="auth-brand">
            <div className="auth-brand-icon">V</div>
            <div>
              <h1>VICO HUB</h1>
              <span>CREATOR PLATFORM</span>
            </div>
          </div>

          <div className="auth-heading">
            <span className="auth-sparkle">
              <Sparkles size={20} />
            </span>

            <h2>
              {mode === 'login' ? 'Bem-vindo de volta!' : 'Crie sua conta'}
            </h2>

            <p>
              {mode === 'login'
                ? 'Entre para acessar seu centro de criação.'
                : 'Comece a organizar seu universo de conteúdo.'}
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <label>
                Nome de usuário
                <div className="auth-input-wrap">
                  <User size={17} />
                  <input
                    type="text"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="Como você quer ser chamado?"
                    autoComplete="username"
                    required
                  />
                </div>
              </label>
            )}

            <label>
              E-mail
              <div className="auth-input-wrap">
                <Mail size={17} />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="seuemail@exemplo.com"
                  autoComplete="email"
                  required
                />
              </div>
            </label>

            <label>
              Senha
              <div className="auth-input-wrap">
                <Lock size={17} />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Digite sua senha"
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  minLength={6}
                  required
                />
              </div>
            </label>

            {error && <div className="auth-message auth-error">{error}</div>}
            {message && (
              <div className="auth-message auth-success">{message}</div>
            )}

            <button className="auth-submit" type="submit" disabled={busy}>
              {mode === 'login' ? <LogIn size={18} /> : <UserPlus size={18} />}
              {busy
                ? 'Aguarde...'
                : mode === 'login'
                  ? 'Entrar na conta'
                  : 'Criar minha conta'}
            </button>
          </form>

          <div className="auth-divider">
            <span>ou continue com</span>
          </div>

          <button
            type="button"
            className="auth-google-custom"
            onClick={handleGoogleLogin}
            disabled={busy}
          >
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.73 7.18l7.65 5.93c4.46-4.12 7.12-10.2 7.12-17.58Z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.28-3.12.78-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.91-5.87l-7.65-5.93c-2.12 1.42-4.84 2.25-8.26 2.25-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
              />
            </svg>

            Continuar com Google
          </button>

          <div className="auth-switch">
            {mode === 'login'
              ? 'Ainda não tem uma conta?'
              : 'Já tem uma conta?'}

            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError('');
                setMessage('');
                setPassword('');
              }}
            >
              {mode === 'login' ? 'Criar conta' : 'Fazer login'}
            </button>
          </div>

          <p className="auth-footer">
            VICO HUB © 2026 · Feito para criadores 💜
          </p>
        </section>
      </main>
    );
  }

  return (
    <>
      {children}

      <button
        className="auth-signout"
        type="button"
        onClick={handleSignOut}
        title="Sair da conta"
      >
        <LogOut size={16} />
        Sair da conta
      </button>

      {error && <div className="auth-floating-error">{error}</div>}
    </>
  );
}
