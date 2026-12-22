import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  LogOut,
  Mail,
  ShieldCheck,
  Smartphone,
  Trash2,
  Tv,
  UserPlus,
  X,
} from 'lucide-react';
import { AGREEMENT_SECTIONS, AVATAR_SWATCHES } from '../data/membership';
import type {
  AuthMode,
  DeviceSession,
  LocalAccount,
  UserProfile,
} from '../types/media';
import { LucianTabs } from './lucian/LucianTabs';

interface AuthModalProps {
  initialMode: AuthMode;
  profile: UserProfile;
  accounts: LocalAccount[];
  devices: DeviceSession[];
  onClose: () => void;
  onLogin: (account: LocalAccount, remember: boolean) => void;
  onRegister: (payload: {
    username: string;
    nickname: string;
    email: string;
    password: string;
    avatarColor: string;
  }) => { ok: boolean; error?: string };
  onResetPassword: (email: string, newPassword: string) => { ok: boolean; error?: string };
  onChangePassword: (oldPassword: string, newPassword: string) => { ok: boolean; error?: string };
  onBindEmail: (email: string) => void;
  onRemoveAccount: (accountId: string) => void;
  onRemoveDevice: (deviceId: string) => void;
  onLogout: () => void;
  onNotify: (message: string, kind?: 'ok' | 'info' | 'err') => void;
}

const AUTH_MODE_TABS = [
  { id: 'login' as const, label: '登录' },
  { id: 'register' as const, label: '注册' },
  { id: 'forgot' as const, label: '找回密码' },
];

const SECURITY_MODE_TABS = [
  { id: 'changePwd' as const, label: '修改密码' },
  { id: 'bindEmail' as const, label: '绑定邮箱' },
  { id: 'devices' as const, label: '设备管理' },
];

const AGREEMENT_TABS = [
  { id: 'terms' as const, label: '用户服务协议' },
  { id: 'privacy' as const, label: '隐私政策' },
];

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode,
  profile,
  accounts,
  devices,
  onClose,
  onLogin,
  onRegister,
  onResetPassword,
  onChangePassword,
  onBindEmail,
  onRemoveAccount,
  onRemoveDevice,
  onLogout,
  onNotify,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    accounts.find((a) => a.username === profile.username)?.id ?? accounts[0]?.id ?? ''
  );

  // Login state
  const [loginIdentity, setLoginIdentity] = useState(
    profile.username ?? accounts[0]?.username ?? ''
  );
  const [loginPassword, setLoginPassword] = useState('demo');
  const [rememberPwd, setRememberPwd] = useState(true);
  const [agreed, setAgreed] = useState(true);

  // Register state
  const [regUsername, setRegUsername] = useState('');
  const [regNickname, setRegNickname] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCode, setRegCode] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regAvatar, setRegAvatar] = useState(AVATAR_SWATCHES[2]);

  // Forgot state
  const [forgotEmail, setForgotEmail] = useState(profile.email || 'cinema@meridian.local');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPwd, setForgotNewPwd] = useState('');

  // Change pwd state
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');

  // Bind email state
  const [bindEmail, setBindEmail] = useState(profile.email ?? '');
  const [bindCode, setBindCode] = useState('');

  // Shared UI states
  const [showPwd, setShowPwd] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [agreementOpen, setAgreementOpen] = useState(false);
  const [agreementTab, setAgreementTab] = useState<'terms' | 'privacy'>('terms');

  // Demo verification code state
  const [expectedCode, setExpectedCode] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const countdownRef = useRef<number | null>(null);

  const isSecurityView = mode === 'changePwd' || mode === 'bindEmail' || mode === 'devices';

  useEffect(() => {
    setErrorMsg('');
    setShowPwd(false);
  }, [mode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (agreementOpen) {
          setAgreementOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [agreementOpen, onClose]);

  useEffect(() => {
    return () => {
      if (countdownRef.current !== null) {
        window.clearInterval(countdownRef.current);
      }
    };
  }, []);

  const handleCapsCheck = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const sendDemoCode = (emailTarget: string) => {
    if (!emailTarget.trim() || !emailTarget.includes('@')) {
      setErrorMsg('请输入有效的邮箱地址');
      return;
    }
    if (countdown > 0) return;

    const code = String(Math.floor(100000 + Math.random() * 900000));
    setExpectedCode(code);
    setErrorMsg('');
    setCountdown(60);
    if (countdownRef.current !== null) window.clearInterval(countdownRef.current);
    countdownRef.current = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (countdownRef.current !== null) {
            window.clearInterval(countdownRef.current);
            countdownRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    onNotify(`演示验证码：${code}（已填入模拟通道）`, 'info');
  };

  const handlePickSavedAccount = (acc: LocalAccount) => {
    setSelectedAccountId(acc.id);
    setLoginIdentity(acc.username);
    setLoginPassword(acc.password);
    setMode('login');
    setErrorMsg('');
  };

  const handleSubmitLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!agreed) {
      setErrorMsg('请先阅读并勾选同意用户服务协议与隐私政策');
      return;
    }
    const id = loginIdentity.trim().toLowerCase();
    const matched = accounts.find(
      (a) => a.username.toLowerCase() === id || a.email.toLowerCase() === id
    );
    if (!matched) {
      setErrorMsg('未找到该账号，可切换上方化身或前往注册');
      return;
    }
    if (matched.password && matched.password !== loginPassword) {
      setErrorMsg('密码不正确（默认演示账号密码为 demo）');
      return;
    }
    onLogin(matched, rememberPwd);
    onClose();
  };

  const handleSubmitRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!agreed) {
      setErrorMsg('请先阅读并勾选同意用户服务协议与隐私政策');
      return;
    }
    if (regUsername.trim().length < 3) {
      setErrorMsg('用户名至少需要 3 个字符');
      return;
    }
    if (!regEmail.includes('@')) {
      setErrorMsg('请输入正确的邮箱格式');
      return;
    }
    if (expectedCode && regCode.trim() !== expectedCode) {
      setErrorMsg('邮箱验证码不匹配，请使用提示中的 6 位演示码');
      return;
    }
    if (regPassword.length < 4) {
      setErrorMsg('密码长度至少 4 位');
      return;
    }
    const res = onRegister({
      username: regUsername.trim(),
      nickname: regNickname.trim() || regUsername.trim(),
      email: regEmail.trim(),
      password: regPassword,
      avatarColor: regAvatar,
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? '注册失败');
      return;
    }
    onClose();
  };

  const handleSubmitForgot = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!forgotEmail.includes('@')) {
      setErrorMsg('请输入绑定的邮箱地址');
      return;
    }
    if (expectedCode && forgotCode.trim() !== expectedCode) {
      setErrorMsg('验证码不匹配，请使用提示中的 6 位演示码');
      return;
    }
    if (forgotNewPwd.length < 4) {
      setErrorMsg('新密码长度至少 4 位');
      return;
    }
    const res = onResetPassword(forgotEmail.trim(), forgotNewPwd);
    if (!res.ok) {
      setErrorMsg(res.error ?? '未找到对应邮箱账号');
      return;
    }
    setMode('login');
    setLoginIdentity(forgotEmail.trim());
    setLoginPassword(forgotNewPwd);
    setForgotCode('');
    setForgotNewPwd('');
  };

  const handleSubmitChangePwd = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (newPwd.length < 4) {
      setErrorMsg('新密码长度至少 4 位');
      return;
    }
    if (newPwd !== confirmNewPwd) {
      setErrorMsg('两次输入的新密码不一致');
      return;
    }
    const res = onChangePassword(oldPwd, newPwd);
    if (!res.ok) {
      setErrorMsg(res.error ?? '原密码不正确');
      return;
    }
    setOldPwd('');
    setNewPwd('');
    setConfirmNewPwd('');
    onClose();
  };

  const handleSubmitBindEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!bindEmail.includes('@')) {
      setErrorMsg('请输入有效的邮箱地址');
      return;
    }
    if (expectedCode && bindCode.trim() !== expectedCode) {
      setErrorMsg('验证码不匹配，请使用提示中的 6 位演示码');
      return;
    }
    onBindEmail(bindEmail.trim());
    setBindCode('');
    onClose();
  };

  const renderDeviceIcon = (os: string) => {
    const lower = os.toLowerCase();
    if (lower.includes('tv')) return <Tv className="h-5 w-5 text-[var(--mdn-gold-light)]" />;
    if (lower.includes('ios') || lower.includes('android')) {
      return <Smartphone className="h-5 w-5 text-[#5AC8FA]" />;
    }
    return <Laptop className="h-5 w-5 text-white/80" />;
  };

  return (
    <div
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-center justify-center bg-black/82 p-4 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="账户与安全中心"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mdn-glass-panel mdn-sheet-in mdn-aurora relative flex max-h-[92vh] w-full max-w-[520px] flex-col overflow-hidden rounded-[30px] border border-white/15">
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭窗口"
          className="mdn-glass-btn absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mdn-no-scrollbar overflow-y-auto px-6 pb-7 pt-7 sm:px-8">
          {/* Header */}
          <div className="pr-10">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-white/70 ring-1 ring-inset ring-white/12">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--mdn-gold-light)]" />
              <span>{isSecurityView ? '账户安全 · 本地演示' : 'Meridian 通行证 · 本地演示'}</span>
            </div>
            <h2 className="mt-3 font-[var(--mdn-font-display)] text-[24px] font-bold tracking-tight text-white">
              {mode === 'login' && '欢迎回到 Meridian'}
              {mode === 'register' && '创建本地视界账号'}
              {mode === 'forgot' && '找回并重置密码'}
              {mode === 'changePwd' && '修改登录密码'}
              {mode === 'bindEmail' && '绑定 / 换绑邮箱'}
              {mode === 'devices' && '在线设备管理'}
            </h2>
            <p className="mt-1 text-[12.5px] text-white/55">
              {isSecurityView
                ? `当前账户：${profile.nickname}（${profile.email}）`
                : '数据仅保存在当前浏览器 localStorage，演示账号密码为 demo。'}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="mt-5">
            {isSecurityView ? (
              <LucianTabs
                options={SECURITY_MODE_TABS}
                value={mode}
                onChange={setMode}
                ariaLabel="账户安全标签"
                className="w-full"
              />
            ) : (
              <LucianTabs
                options={AUTH_MODE_TABS}
                value={mode}
                onChange={setMode}
                ariaLabel="登录注册标签"
                className="w-full"
              />
            )}
          </div>

          {/* Saved Accounts Avatar Cluster ("选择视界化身") on Login */}
          {mode === 'login' && accounts.length > 0 && (
            <div className="mt-5">
              <p className="mb-2.5 text-[11.5px] font-medium tracking-wider text-white/45">
                选择视界化身（点击快速切换）
              </p>
              <div className="mdn-no-scrollbar flex items-center gap-3 overflow-x-auto pb-1">
                {accounts.map((acc) => {
                  const selected = acc.id === selectedAccountId;
                  return (
                    <div key={acc.id} className="group relative flex shrink-0 flex-col items-center">
                      <button
                        type="button"
                        onClick={() => handlePickSavedAccount(acc)}
                        className={`flex h-12 w-12 items-center justify-center rounded-full text-[16px] font-bold text-white transition-all ${
                          selected
                            ? 'scale-105 ring-2 ring-[var(--mdn-gold)] ring-offset-2 ring-offset-[#121216]'
                            : 'opacity-75 ring-1 ring-white/20 hover:opacity-100'
                        }`}
                        style={{ background: acc.avatarColor }}
                        title={`${acc.nickname} (${acc.tier})`}
                      >
                        {acc.nickname.slice(0, 1).toUpperCase()}
                      </button>
                      {accounts.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveAccount(acc.id);
                          }}
                          aria-label={`移除账号 ${acc.nickname}`}
                          className="absolute -right-1 -top-1 hidden h-4 w-4 items-center justify-center rounded-full bg-[#FF453A] text-white group-hover:flex"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      )}
                      <span className="mt-1.5 max-w-[66px] truncate text-[11px] text-white/75">
                        {acc.nickname}
                      </span>
                      <span className="text-[9.5px] text-[var(--mdn-gold-light)]/90">
                        {acc.tier}
                      </span>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="flex shrink-0 flex-col items-center text-white/50 transition-colors hover:text-white"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-white/25 bg-white/[0.04]">
                    <UserPlus className="h-4 w-4" />
                  </span>
                  <span className="mt-1.5 text-[11px]">新增账号</span>
                  <span className="text-[9.5px] opacity-0">占位</span>
                </button>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-[14px] border border-[#FF453A]/35 bg-[#FF453A]/12 px-3.5 py-2.5 text-[12.5px] text-[#FF8B82]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleSubmitLogin} className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-white/65">用户名或邮箱</span>
                <input
                  type="text"
                  value={loginIdentity}
                  onChange={(e) => setLoginIdentity(e.target.value)}
                  placeholder="meridian_demo 或邮箱"
                  className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] px-4 text-[14px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                />
              </label>

              <label className="block">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[12px] text-white/65">密码</span>
                  {capsLockOn && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FF9F0A]/20 px-2 py-0.5 text-[10.5px] text-[#FFD080]">
                      大写锁定已开启
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    onKeyUp={handleCapsCheck}
                    onKeyDown={handleCapsCheck}
                    placeholder="默认演示密码：demo"
                    className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] pl-4 pr-11 text-[14px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? '隐藏密码' : '显示密码'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <div className="flex items-center justify-between text-[12.5px]">
                <label className="inline-flex cursor-pointer items-center gap-2 text-white/75">
                  <input
                    type="checkbox"
                    checked={rememberPwd}
                    onChange={(e) => setRememberPwd(e.target.checked)}
                    className="h-4 w-4 rounded border-white/30 accent-[var(--mdn-gold)]"
                  />
                  <span>记住登录状态</span>
                </label>
                <button
                  type="button"
                  onClick={() => setMode('forgot')}
                  className="text-white/60 transition-colors hover:text-[var(--mdn-gold-light)]"
                >
                  忘记密码？
                </button>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-[14px] bg-white/[0.04] p-3 text-[12px] text-white/65">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--mdn-gold)]"
                />
                <span>
                  我已阅读并同意{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAgreementTab('terms');
                      setAgreementOpen(true);
                    }}
                    className="text-[var(--mdn-gold-light)] underline-offset-2 hover:underline"
                  >
                    用户服务协议
                  </button>{' '}
                  与{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAgreementTab('privacy');
                      setAgreementOpen(true);
                    }}
                    className="text-[var(--mdn-gold-light)] underline-offset-2 hover:underline"
                  >
                    隐私政策
                  </button>
                </span>
              </label>

              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center rounded-full bg-white text-[14px] font-semibold text-[#111] shadow-[0_10px_30px_rgba(255,255,255,0.16)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
              >
                登录并切换视界
              </button>

              {profile.loggedIn !== false && (
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.04] text-[13px] text-white/70 transition-colors hover:bg-[#FF453A]/15 hover:text-[#FF8B82]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>退出当前登录（切至访客态）</span>
                </button>
              )}
            </form>
          )}

          {/* REGISTER FORM */}
          {mode === 'register' && (
            <form onSubmit={handleSubmitRegister} className="mt-5 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-white/65">用户名</span>
                  <input
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="至少 3 位字符"
                    className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] px-3.5 text-[13.5px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-white/65">显示昵称</span>
                  <input
                    type="text"
                    value={regNickname}
                    onChange={(e) => setRegNickname(e.target.value)}
                    placeholder="例如：星际观影人"
                    className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] px-3.5 text-[13.5px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-[12px] text-white/65">电子邮箱</span>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] px-3.5 text-[13.5px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                />
              </label>

              <div>
                <span className="mb-1.5 block text-[12px] text-white/65">邮箱验证码（可选演示）</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={regCode}
                    onChange={(e) => setRegCode(e.target.value)}
                    placeholder="点击右侧获取演示码"
                    maxLength={6}
                    className="h-11 min-w-0 flex-1 rounded-[14px] border border-white/12 bg-white/[0.06] px-3.5 text-[13.5px] tracking-widest text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={() => sendDemoCode(regEmail)}
                    className="mdn-glass-btn h-11 shrink-0 rounded-[14px] px-4 text-[12.5px] font-medium disabled:opacity-50"
                  >
                    {countdown > 0 ? `${countdown}s 后重试` : '发送演示码'}
                  </button>
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-[12px] text-white/65">设置密码</span>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="至少 4 位演示密码"
                    className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] pl-3.5 pr-11 text-[13.5px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? '隐藏密码' : '显示密码'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <div>
                <span className="mb-2 block text-[12px] text-white/65">选择化身色调</span>
                <div className="flex items-center gap-2.5">
                  {AVATAR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setRegAvatar(swatch)}
                      aria-label="选择头像色调"
                      className={`h-7 w-7 rounded-full transition-transform hover:scale-110 ${
                        regAvatar === swatch ? 'ring-2 ring-white ring-offset-2 ring-offset-[#121216]' : ''
                      }`}
                      style={{ background: swatch }}
                    />
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-[12px] text-white/65">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="h-4 w-4 shrink-0 accent-[var(--mdn-gold)]"
                />
                <span>
                  同意{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAgreementTab('terms');
                      setAgreementOpen(true);
                    }}
                    className="text-[var(--mdn-gold-light)] hover:underline"
                  >
                    用户协议
                  </button>{' '}
                  与{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAgreementTab('privacy');
                      setAgreementOpen(true);
                    }}
                    className="text-[var(--mdn-gold-light)] hover:underline"
                  >
                    隐私政策
                  </button>
                </span>
              </label>

              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center rounded-full bg-white text-[14px] font-semibold text-[#111] transition-transform hover:scale-[1.01]"
              >
                注册并立即登录
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD FORM */}
          {mode === 'forgot' && (
            <form onSubmit={handleSubmitForgot} className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-white/65">绑定邮箱</span>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="cinema@meridian.local"
                  className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] px-4 text-[14px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                />
              </label>

              <div>
                <span className="mb-1.5 block text-[12px] text-white/65">验证码</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value)}
                    placeholder="6 位演示验证码"
                    maxLength={6}
                    className="h-11 min-w-0 flex-1 rounded-[14px] border border-white/12 bg-white/[0.06] px-3.5 text-[14px] tracking-widest text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={() => sendDemoCode(forgotEmail)}
                    className="mdn-glass-btn h-11 shrink-0 rounded-[14px] px-4 text-[12.5px] font-medium disabled:opacity-50"
                  >
                    {countdown > 0 ? `${countdown}s 后重试` : '发送演示码'}
                  </button>
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-[12px] text-white/65">新密码</span>
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={forgotNewPwd}
                  onChange={(e) => setForgotNewPwd(e.target.value)}
                  placeholder="输入新的本地演示密码"
                  className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] px-4 text-[14px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                />
              </label>

              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center rounded-full bg-white text-[14px] font-semibold text-[#111]"
              >
                确认重置密码
              </button>
            </form>
          )}

          {/* CHANGE PASSWORD FORM */}
          {mode === 'changePwd' && (
            <form onSubmit={handleSubmitChangePwd} className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-white/65">当前密码</span>
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={oldPwd}
                  onChange={(e) => setOldPwd(e.target.value)}
                  placeholder="默认演示密码为 demo"
                  className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] px-4 text-[14px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-white/65">新密码</span>
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  placeholder="至少 4 位"
                  className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] px-4 text-[14px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] text-white/65">确认新密码</span>
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={confirmNewPwd}
                  onChange={(e) => setConfirmNewPwd(e.target.value)}
                  placeholder="再次输入新密码"
                  className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] px-4 text-[14px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-[14px] font-semibold text-[#111]"
              >
                <KeyRound className="h-4 w-4" />
                <span>保存新密码</span>
              </button>
            </form>
          )}

          {/* BIND EMAIL FORM */}
          {mode === 'bindEmail' && (
            <form onSubmit={handleSubmitBindEmail} className="mt-5 space-y-4">
              <div className="flex items-center justify-between rounded-[14px] border border-white/10 bg-white/[0.04] px-4 py-3 text-[13px]">
                <span className="flex items-center gap-2 text-white/75">
                  <Mail className="h-4 w-4 text-[var(--mdn-gold-light)]" />
                  <span>当前状态</span>
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                    profile.emailBound !== false
                      ? 'bg-[#30D158]/20 text-[#69EB88]'
                      : 'bg-[#FF9F0A]/20 text-[#FFD080]'
                  }`}
                >
                  {profile.emailBound !== false ? '已绑定' : '待验证'}
                </span>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-[12px] text-white/65">新邮箱地址</span>
                <input
                  type="email"
                  value={bindEmail}
                  onChange={(e) => setBindEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-11 w-full rounded-[14px] border border-white/12 bg-white/[0.06] px-4 text-[14px] text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                />
              </label>

              <div>
                <span className="mb-1.5 block text-[12px] text-white/65">验证码（可选演示）</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={bindCode}
                    onChange={(e) => setBindCode(e.target.value)}
                    placeholder="输入 6 位演示码"
                    maxLength={6}
                    className="h-11 min-w-0 flex-1 rounded-[14px] border border-white/12 bg-white/[0.06] px-3.5 text-[14px] tracking-widest text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={() => sendDemoCode(bindEmail)}
                    className="mdn-glass-btn h-11 shrink-0 rounded-[14px] px-4 text-[12.5px] font-medium disabled:opacity-50"
                  >
                    {countdown > 0 ? `${countdown}s` : '发送演示码'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-[14px] font-semibold text-[#111]"
              >
                <Check className="h-4 w-4" />
                <span>确认绑定邮箱</span>
              </button>
            </form>
          )}

          {/* DEVICES MANAGEMENT */}
          {mode === 'devices' && (
            <div className="mt-5 space-y-2.5">
              {devices.map((dev) => (
                <div
                  key={dev.id}
                  className="flex items-center gap-3.5 rounded-[16px] border border-white/10 bg-white/[0.04] p-3.5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.07]">
                    {renderDeviceIcon(dev.os)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[13.5px] font-semibold text-white">{dev.name}</p>
                      {dev.isCurrent && (
                        <span className="shrink-0 rounded-full bg-[#30D158]/20 px-2 py-0.5 text-[10.5px] font-medium text-[#69EB88]">
                          本机
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-white/50">
                      {dev.os} · {dev.location} · {dev.lastActive}
                    </p>
                  </div>
                  {!dev.isCurrent && (
                    <button
                      type="button"
                      onClick={() => onRemoveDevice(dev.id)}
                      aria-label={`踢出设备 ${dev.name}`}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#FF453A]/15 px-3 text-[11.5px] font-medium text-[#FF8B82] transition-colors hover:bg-[#FF453A] hover:text-white"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>下线</span>
                    </button>
                  )}
                </div>
              ))}
              {devices.length <= 1 && (
                <p className="py-3 text-center text-[12.5px] text-white/45">
                  其余登录设备已全部安全下线
                </p>
              )}
            </div>
          )}

          {/* Switch between Auth and Security */}
          <div className="mt-5 flex justify-center border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => setMode(isSecurityView ? 'login' : 'devices')}
              className="text-[12.5px] text-white/55 transition-colors hover:text-[var(--mdn-gold-light)]"
            >
              {isSecurityView ? '← 返回登录 / 切换账号' : '前往修改密码 / 绑定邮箱 / 设备管理 →'}
            </button>
          </div>
        </div>
      </div>

      {/* Inline Agreement / Privacy Modal */}
      {agreementOpen && (
        <div
          className="mdn-fade-in fixed inset-0 z-[10] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAgreementOpen(false);
          }}
        >
          <div className="mdn-glass-panel mdn-sheet-in flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-[24px] p-6">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-[18px] font-bold text-white">
                {AGREEMENT_SECTIONS[agreementTab].title}
              </h3>
              <button
                type="button"
                onClick={() => setAgreementOpen(false)}
                aria-label="关闭协议"
                className="mdn-glass-btn flex h-8 w-8 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">
              <LucianTabs
                options={AGREEMENT_TABS}
                value={agreementTab}
                onChange={setAgreementTab}
                ariaLabel="协议切换"
              />
            </div>
            <div className="mdn-no-scrollbar mt-4 space-y-3 overflow-y-auto text-[13.5px] leading-relaxed text-white/75">
              {AGREEMENT_SECTIONS[agreementTab].paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setAgreed(true);
                setAgreementOpen(false);
              }}
              className="mt-5 h-10 w-full rounded-full bg-white text-[13.5px] font-semibold text-[#111]"
            >
              我已阅读并知晓
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
