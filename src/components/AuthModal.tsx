import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Laptop,
  LogOut,
  Plus,
  Smartphone,
  Tv,
  X,
} from 'lucide-react';
import authBackdrop from '../assets/images/poster_amber_meridian_1797933277461.jpg';
import { AGREEMENT_SECTIONS, AVATAR_SWATCHES } from '../data/membership';
import type {
  AuthMode,
  DeviceSession,
  LocalAccount,
  UserProfile,
} from '../types/media';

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

const AUTH_MODE_TABS: Array<{ id: 'login' | 'register' | 'forgot'; label: string }> = [
  { id: 'login', label: '账号' },
  { id: 'register', label: '注册' },
  { id: 'forgot', label: '找回' },
];

const SECURITY_MODE_TABS: Array<{ id: 'changePwd' | 'bindEmail' | 'devices'; label: string }> = [
  { id: 'devices', label: '设备' },
  { id: 'changePwd', label: '密码' },
  { id: 'bindEmail', label: '邮箱' },
];

const AGREEMENT_TABS: Array<{ id: 'terms' | 'privacy'; label: string }> = [
  { id: 'terms', label: '服务协议' },
  { id: 'privacy', label: '隐私政策' },
];

const INPUT_CLASS =
  'h-10 w-full rounded-[10px] border border-white/[0.1] bg-white/[0.05] px-3.5 text-[13.5px] text-white placeholder-white/30 transition-colors focus:border-white/40 focus:bg-white/[0.08] focus:outline-none';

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
  const [showManualLogin, setShowManualLogin] = useState(accounts.length === 0);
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
        if (agreementOpen) setAgreementOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [agreementOpen, onClose]);

  useEffect(() => {
    return () => {
      if (countdownRef.current !== null) window.clearInterval(countdownRef.current);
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

    onNotify(`演示验证码：${code}`, 'info');
  };

  const handleQuickSwitch = (acc: LocalAccount) => {
    setSelectedAccountId(acc.id);
    setLoginIdentity(acc.username);
    setLoginPassword(acc.password);
    setErrorMsg('');
    onLogin(acc, rememberPwd);
    onClose();
  };

  const handleSubmitLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!agreed) {
      setErrorMsg('请先勾选同意服务协议与隐私政策');
      return;
    }
    const id = loginIdentity.trim().toLowerCase();
    const matched = accounts.find(
      (a) => a.username.toLowerCase() === id || a.email.toLowerCase() === id
    );
    if (!matched) {
      setErrorMsg('未找到该账号，可选择左侧账号或前往注册');
      return;
    }
    if (matched.password && matched.password !== loginPassword) {
      setErrorMsg('密码不正确（默认演示密码为 demo）');
      return;
    }
    onLogin(matched, rememberPwd);
    onClose();
  };

  const handleSubmitRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!agreed) {
      setErrorMsg('请先勾选同意服务协议与隐私政策');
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
      setErrorMsg('验证码不匹配');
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
      setErrorMsg('验证码不匹配');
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
    setShowManualLogin(true);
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
      setErrorMsg('验证码不匹配');
      return;
    }
    onBindEmail(bindEmail.trim());
    setBindCode('');
    onClose();
  };

  const renderDeviceIcon = (os: string) => {
    const lower = os.toLowerCase();
    if (lower.includes('tv')) return <Tv className="h-4.5 w-4.5 text-white/70" />;
    if (lower.includes('ios') || lower.includes('android')) {
      return <Smartphone className="h-4.5 w-4.5 text-white/70" />;
    }
    return <Laptop className="h-4.5 w-4.5 text-white/70" />;
  };

  const heading =
    mode === 'login'
      ? showManualLogin
        ? '账号登录'
        : '切换账号'
      : mode === 'register'
        ? '注册账号'
        : mode === 'forgot'
          ? '找回密码'
          : mode === 'changePwd'
            ? '修改密码'
            : mode === 'bindEmail'
              ? '绑定邮箱'
              : '设备管理';

  const activeTabs = isSecurityView ? SECURITY_MODE_TABS : AUTH_MODE_TABS;

  return (
    <div
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-center justify-center bg-black/78 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="切换账号与安全"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mdn-sheet-in relative grid max-h-[90vh] w-full max-w-[780px] grid-cols-1 overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#111113] shadow-[0_28px_80px_rgba(0,0,0,0.68)] md:grid-cols-[276px_1fr]">
        {/* Left Cinema Artwork Column (desktop only) */}
        <div className="relative hidden overflow-hidden md:flex md:flex-col md:justify-between md:p-7">
          <img
            src={authBackdrop}
            alt="Meridian 影院视觉"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(10,10,12,0.52) 0%, rgba(10,10,12,0.18) 48%, rgba(10,10,12,0.86) 100%)',
            }}
          />
          <div className="relative z-10">
            <span
              className="text-[20px] font-bold tracking-[0.06em] text-white"
              style={{ fontFamily: 'var(--mdn-font-cinema)' }}
            >
              Meridian
            </span>
          </div>
          <div className="relative z-10">
            <p
              className="text-[19px] font-semibold leading-snug text-white/95"
              style={{ fontFamily: 'var(--mdn-font-cinema)' }}
            >
              每一帧光影
              <br />
              都值得安静收藏
            </p>
            <p className="mt-2.5 text-[12px] text-white/55">
              观影进度 · 片单收藏 · 媒体源同步
            </p>
          </div>
        </div>

        {/* Right Account & Form Column */}
        <div className="relative flex min-h-0 flex-col bg-[#111113]">
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭窗口"
            className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mdn-no-scrollbar flex-1 overflow-y-auto px-6 pb-6 pt-7 sm:px-8 sm:pt-8">
            {/* Clean Title */}
            <div className="pr-8">
              <h2 className="font-[var(--mdn-font-display)] text-[22px] font-semibold tracking-[-0.02em] text-white">
                {heading}
              </h2>
              <p className="mt-1 text-[12.5px] text-white/45">
                {isSecurityView
                  ? `${profile.nickname} · ${profile.email}`
                  : '演示账号密码均为 demo'}
              </p>
            </div>

            {/* Minimal Underline Tabs */}
            <div
              className="mt-5 flex items-center gap-6 border-b border-white/[0.08]"
              role="tablist"
              aria-label={isSecurityView ? '账户安全' : '账号操作'}
            >
              {activeTabs.map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMode(tab.id);
                      if (tab.id === 'login') setShowManualLogin(false);
                    }}
                    className={`relative pb-2.5 text-[13px] font-medium transition-colors ${
                      active ? 'text-white' : 'text-white/45 hover:text-white/80'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-white"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Error Banner */}
            {errorMsg && (
              <div
                role="alert"
                className="mt-4 flex items-center gap-2 rounded-[10px] bg-[#FF453A]/12 px-3 py-2 text-[12.5px] text-[#FF8B82]"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* LOGIN / ACCOUNT SWITCHER */}
            {mode === 'login' && (
              <div className="mt-5">
                {!showManualLogin && accounts.length > 0 ? (
                  <div className="space-y-1.5">
                    {accounts.map((acc) => {
                      const isCurrent =
                        profile.loggedIn !== false && acc.username === profile.username;
                      const isSelected = acc.id === selectedAccountId;
                      return (
                        <div
                          key={acc.id}
                          className={`group flex items-center gap-3 rounded-[12px] px-3 py-2.5 transition-colors ${
                            isCurrent
                              ? 'bg-white/[0.08]'
                              : isSelected
                                ? 'bg-white/[0.06] hover:bg-white/[0.1]'
                                : 'hover:bg-white/[0.06]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleQuickSwitch(acc)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <span
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold text-white"
                              style={{ background: acc.avatarColor }}
                            >
                              {acc.nickname.slice(0, 1).toUpperCase()}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-[14px] font-medium text-white">
                                  {acc.nickname}
                                </span>
                                {isCurrent && (
                                  <span className="text-[11px] font-medium text-white/50">
                                    当前
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-[12px] text-white/45">
                                {acc.email} · {acc.tier}
                              </p>
                            </div>
                          </button>

                          <div className="flex shrink-0 items-center gap-1">
                            {isCurrent ? (
                              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#111]">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleQuickSwitch(acc)}
                                  className="inline-flex h-7 items-center gap-1 rounded-full bg-white/[0.08] px-2.5 text-[11.5px] font-medium text-white/85 opacity-100 transition-colors hover:bg-white hover:text-[#111] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                                >
                                  切换
                                </button>
                                {accounts.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => onRemoveAccount(acc.id)}
                                    aria-label={`移除账号 ${acc.nickname}`}
                                    className="flex h-7 w-7 items-center justify-center rounded-full text-white/35 opacity-100 transition-colors hover:bg-[#FF453A]/15 hover:text-[#FF8B82] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    <div className="grid grid-cols-2 gap-2.5 pt-3">
                      <button
                        type="button"
                        onClick={() => setShowManualLogin(true)}
                        className="flex h-9.5 items-center justify-center gap-1.5 rounded-[10px] bg-white/[0.06] text-[12.5px] font-medium text-white/82 transition-colors hover:bg-white/[0.11] hover:text-white"
                      >
                        <span>账号密码登录</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode('register')}
                        className="flex h-9.5 items-center justify-center gap-1.5 rounded-[10px] bg-white text-[12.5px] font-semibold text-[#111] transition-transform hover:scale-[1.01] active:scale-[0.99]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>新建账号</span>
                      </button>
                    </div>

                    {profile.loggedIn !== false && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            onLogout();
                            onClose();
                          }}
                          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] text-[12.5px] text-white/45 transition-colors hover:bg-white/[0.05] hover:text-[#FF8B82]"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>退出登录</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleSubmitLogin} className="space-y-3.5">
                    <label className="block">
                      <span className="mb-1.5 block text-[12px] text-white/55">用户名或邮箱</span>
                      <input
                        type="text"
                        value={loginIdentity}
                        onChange={(e) => setLoginIdentity(e.target.value)}
                        placeholder="meridian_demo"
                        className={INPUT_CLASS}
                      />
                    </label>

                    <label className="block">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[12px] text-white/55">密码</span>
                        {capsLockOn && (
                          <span className="text-[11px] text-[#FFD080]">大写锁定已开启</span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type={showPwd ? 'text' : 'password'}
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          onKeyUp={handleCapsCheck}
                          onKeyDown={handleCapsCheck}
                          placeholder="默认密码：demo"
                          className={`${INPUT_CLASS} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPwd((v) => !v)}
                          aria-label={showPwd ? '隐藏密码' : '显示密码'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                        >
                          {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </label>

                    <div className="flex items-center justify-between text-[12px]">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-white/65">
                        <input
                          type="checkbox"
                          checked={rememberPwd}
                          onChange={(e) => setRememberPwd(e.target.checked)}
                          className="h-3.5 w-3.5 rounded accent-white"
                        />
                        <span>记住登录</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setMode('forgot')}
                        className="text-white/50 transition-colors hover:text-white"
                      >
                        忘记密码
                      </button>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-white/48">
                      <input
                        type="checkbox"
                        checked={agreed}
                        onChange={(e) => setAgreed(e.target.checked)}
                        className="h-3.5 w-3.5 shrink-0 accent-white"
                      />
                      <span>
                        同意{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setAgreementTab('terms');
                            setAgreementOpen(true);
                          }}
                          className="text-white/75 underline underline-offset-2 hover:text-white"
                        >
                          服务协议
                        </button>{' '}
                        与{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setAgreementTab('privacy');
                            setAgreementOpen(true);
                          }}
                          className="text-white/75 underline underline-offset-2 hover:text-white"
                        >
                          隐私政策
                        </button>
                      </span>
                    </label>

                    <button
                      type="submit"
                      className="flex h-10 w-full items-center justify-center rounded-[10px] bg-white text-[13.5px] font-semibold text-[#111] transition-transform hover:scale-[1.01] active:scale-[0.99]"
                    >
                      登录
                    </button>

                    {accounts.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowManualLogin(false)}
                        className="w-full pt-1 text-center text-[12px] text-white/45 transition-colors hover:text-white"
                      >
                        返回已保存账号
                      </button>
                    )}
                  </form>
                )}
              </div>
            )}

            {/* REGISTER FORM */}
            {mode === 'register' && (
              <form onSubmit={handleSubmitRegister} className="mt-5 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[12px] text-white/55">用户名</span>
                    <input
                      type="text"
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      placeholder="至少 3 位字符"
                      className={INPUT_CLASS}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[12px] text-white/55">昵称</span>
                    <input
                      type="text"
                      value={regNickname}
                      onChange={(e) => setRegNickname(e.target.value)}
                      placeholder="显示名称"
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[12px] text-white/55">邮箱</span>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={INPUT_CLASS}
                  />
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={regCode}
                    onChange={(e) => setRegCode(e.target.value)}
                    placeholder="验证码（可选）"
                    maxLength={6}
                    className={`${INPUT_CLASS} min-w-0 flex-1 tracking-widest`}
                  />
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={() => sendDemoCode(regEmail)}
                    className="h-10 shrink-0 rounded-[10px] bg-white/[0.08] px-3.5 text-[12px] font-medium text-white/85 transition-colors hover:bg-white/[0.15] disabled:opacity-45"
                  >
                    {countdown > 0 ? `${countdown}s` : '获取验证码'}
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="设置密码（至少 4 位）"
                    className={`${INPUT_CLASS} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? '隐藏密码' : '显示密码'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[12px] text-white/50">头像色</span>
                  <div className="flex items-center gap-2">
                    {AVATAR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => setRegAvatar(swatch)}
                        aria-label="选择头像色调"
                        className={`h-6 w-6 rounded-full transition-transform hover:scale-110 ${
                          regAvatar === swatch
                            ? 'ring-2 ring-white ring-offset-2 ring-offset-[#111113]'
                            : 'opacity-80'
                        }`}
                        style={{ background: swatch }}
                      />
                    ))}
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-[11.5px] text-white/48">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="h-3.5 w-3.5 shrink-0 accent-white"
                  />
                  <span>
                    同意{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAgreementTab('terms');
                        setAgreementOpen(true);
                      }}
                      className="text-white/75 underline underline-offset-2 hover:text-white"
                    >
                      服务协议
                    </button>{' '}
                    与{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAgreementTab('privacy');
                        setAgreementOpen(true);
                      }}
                      className="text-white/75 underline underline-offset-2 hover:text-white"
                    >
                      隐私政策
                    </button>
                  </span>
                </label>

                <button
                  type="submit"
                  className="flex h-10 w-full items-center justify-center rounded-[10px] bg-white text-[13.5px] font-semibold text-[#111] transition-transform hover:scale-[1.01] active:scale-[0.99]"
                >
                  创建并登录
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {mode === 'forgot' && (
              <form onSubmit={handleSubmitForgot} className="mt-5 space-y-3.5">
                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-white/55">绑定邮箱</span>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="cinema@meridian.local"
                    className={INPUT_CLASS}
                  />
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value)}
                    placeholder="6 位验证码"
                    maxLength={6}
                    className={`${INPUT_CLASS} min-w-0 flex-1 tracking-widest`}
                  />
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={() => sendDemoCode(forgotEmail)}
                    className="h-10 shrink-0 rounded-[10px] bg-white/[0.08] px-3.5 text-[12px] font-medium text-white/85 transition-colors hover:bg-white/[0.15] disabled:opacity-45"
                  >
                    {countdown > 0 ? `${countdown}s` : '获取验证码'}
                  </button>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-white/55">新密码</span>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={forgotNewPwd}
                    onChange={(e) => setForgotNewPwd(e.target.value)}
                    placeholder="至少 4 位"
                    className={INPUT_CLASS}
                  />
                </label>

                <button
                  type="submit"
                  className="flex h-10 w-full items-center justify-center rounded-[10px] bg-white text-[13.5px] font-semibold text-[#111]"
                >
                  重置密码
                </button>
              </form>
            )}

            {/* CHANGE PASSWORD FORM */}
            {mode === 'changePwd' && (
              <form onSubmit={handleSubmitChangePwd} className="mt-5 space-y-3.5">
                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-white/55">当前密码</span>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={oldPwd}
                    onChange={(e) => setOldPwd(e.target.value)}
                    placeholder="默认密码为 demo"
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-white/55">新密码</span>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    placeholder="至少 4 位"
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-white/55">确认新密码</span>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={confirmNewPwd}
                    onChange={(e) => setConfirmNewPwd(e.target.value)}
                    placeholder="再次输入新密码"
                    className={INPUT_CLASS}
                  />
                </label>
                <button
                  type="submit"
                  className="flex h-10 w-full items-center justify-center rounded-[10px] bg-white text-[13.5px] font-semibold text-[#111]"
                >
                  保存
                </button>
              </form>
            )}

            {/* BIND EMAIL FORM */}
            {mode === 'bindEmail' && (
              <form onSubmit={handleSubmitBindEmail} className="mt-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3 text-[12.5px]">
                  <span className="text-white/55">当前状态</span>
                  <span className="font-medium text-white/88">
                    {profile.emailBound !== false ? '已绑定' : '未绑定'}
                  </span>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-white/55">邮箱地址</span>
                  <input
                    type="email"
                    value={bindEmail}
                    onChange={(e) => setBindEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={INPUT_CLASS}
                  />
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={bindCode}
                    onChange={(e) => setBindCode(e.target.value)}
                    placeholder="验证码（可选）"
                    maxLength={6}
                    className={`${INPUT_CLASS} min-w-0 flex-1 tracking-widest`}
                  />
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={() => sendDemoCode(bindEmail)}
                    className="h-10 shrink-0 rounded-[10px] bg-white/[0.08] px-3.5 text-[12px] font-medium text-white/85 transition-colors hover:bg-white/[0.15] disabled:opacity-45"
                  >
                    {countdown > 0 ? `${countdown}s` : '获取验证码'}
                  </button>
                </div>

                <button
                  type="submit"
                  className="flex h-10 w-full items-center justify-center rounded-[10px] bg-white text-[13.5px] font-semibold text-[#111]"
                >
                  确认绑定
                </button>
              </form>
            )}

            {/* DEVICES MANAGEMENT */}
            {mode === 'devices' && (
              <div className="mt-4 divide-y divide-white/[0.06]">
                {devices.map((dev) => (
                  <div key={dev.id} className="flex items-center gap-3 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white/[0.06]">
                      {renderDeviceIcon(dev.os)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[13.5px] font-medium text-white">{dev.name}</p>
                        {dev.isCurrent && (
                          <span className="shrink-0 text-[11px] text-white/45">本机</span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[12px] text-white/45">
                        {dev.os} · {dev.location} · {dev.lastActive}
                      </p>
                    </div>
                    {!dev.isCurrent && (
                      <button
                        type="button"
                        onClick={() => onRemoveDevice(dev.id)}
                        aria-label={`下线设备 ${dev.name}`}
                        className="shrink-0 rounded-[8px] px-2.5 py-1 text-[12px] text-white/55 transition-colors hover:bg-[#FF453A]/15 hover:text-[#FF8B82]"
                      >
                        下线
                      </button>
                    )}
                  </div>
                ))}
                {devices.length <= 1 && (
                  <p className="py-6 text-center text-[12.5px] text-white/42">
                    仅当前设备在线
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Quiet Footer Switcher */}
          <div className="flex items-center justify-between border-t border-white/[0.06] px-6 py-3.5 sm:px-8">
            <button
              type="button"
              onClick={() => {
                setMode(isSecurityView ? 'login' : 'devices');
                setShowManualLogin(false);
              }}
              className="inline-flex items-center gap-1.5 text-[12px] text-white/48 transition-colors hover:text-white"
            >
              <span>{isSecurityView ? '返回切换账号' : '安全与设备'}</span>
              {!isSecurityView && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
            <span className="text-[11px] text-white/28">Meridian</span>
          </div>
        </div>
      </div>

      {/* Inline Agreement / Privacy Modal */}
      {agreementOpen && (
        <div
          className="mdn-fade-in fixed inset-0 z-[10] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAgreementOpen(false);
          }}
        >
          <div className="mdn-sheet-in flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-[18px] border border-white/[0.08] bg-[#141416] p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-[17px] font-semibold text-white">
                {AGREEMENT_SECTIONS[agreementTab].title}
              </h3>
              <button
                type="button"
                onClick={() => setAgreementOpen(false)}
                aria-label="关闭协议"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/50 hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex gap-5 border-b border-white/[0.08]">
              {AGREEMENT_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAgreementTab(tab.id)}
                  className={`relative pb-2 text-[12.5px] font-medium transition-colors ${
                    agreementTab === tab.id ? 'text-white' : 'text-white/45 hover:text-white/80'
                  }`}
                >
                  {tab.label}
                  {agreementTab === tab.id && (
                    <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-white" />
                  )}
                </button>
              ))}
            </div>
            <div className="mdn-no-scrollbar mt-4 space-y-3 overflow-y-auto text-[13px] leading-relaxed text-white/68">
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
              className="mt-5 h-9.5 w-full rounded-[10px] bg-white text-[13px] font-semibold text-[#111]"
            >
              我已阅读
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
