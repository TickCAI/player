import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Crown,
  Gift,
  MoveHorizontal,
  ReceiptText,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import {
  DEMO_REDEEM_CODES,
  LIFETIME_EXPIRE_DATE,
  MEMBERSHIP_PLANS,
  PRO_COMPARE_ITEMS,
  formatShortDateTime,
} from '../data/membership';
import type {
  MembershipPlan,
  MembershipTab,
  OrderRecord,
  PaymentMethod,
  RedeemRecord,
  UserProfile,
} from '../types/media';
import { LucianTabs } from './lucian/LucianTabs';

interface MembershipModalProps {
  initialTab?: MembershipTab;
  profile: UserProfile;
  orders: OrderRecord[];
  redeemRecords: RedeemRecord[];
  trialClaimed: boolean;
  onClose: () => void;
  onCompleteOrder: (plan: MembershipPlan, method: PaymentMethod) => OrderRecord;
  onRedeemCode: (rawCode: string) => { ok: boolean; error?: string; record?: RedeemRecord };
  onClaimTrial: () => void;
}

interface VoucherState {
  title: string;
  subtitle: string;
  code: string;
  expireAfter: string;
  accentLabel: string;
}

const MAIN_TABS = [
  { id: 'recharge' as const, label: '会员直冲' },
  { id: 'redeem' as const, label: '激活码充值' },
  { id: 'history' as const, label: '订单与兑换' },
];

// Deterministic decorative QR matrix for demo checkout (no external API needed)
const DEMO_QR_MODULES: boolean[] = Array.from({ length: 21 * 21 }, (_, idx) => {
  const r = Math.floor(idx / 21);
  const c = idx % 21;
  const inFinder = (tr: number, tc: number) => {
    const dr = r - tr;
    const dc = c - tc;
    if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null;
    if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
    if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
    return false;
  };
  const f1 = inFinder(0, 0);
  if (f1 !== null) return f1;
  const f2 = inFinder(0, 14);
  if (f2 !== null) return f2;
  const f3 = inFinder(14, 0);
  if (f3 !== null) return f3;
  if (r === 7 || c === 7) return false;
  return (r * 31 + c * 17 + r * c) % 3 !== 0;
});

function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MembershipModal: React.FC<MembershipModalProps> = ({
  initialTab = 'recharge',
  profile,
  orders,
  redeemRecords,
  trialClaimed,
  onClose,
  onCompleteOrder,
  onRedeemCode,
  onClaimTrial,
}) => {
  const [tab, setTab] = useState<MembershipTab>(initialTab);

  // Comparison slider state
  const [compareIdx, setCompareIdx] = useState(0);
  const [sliderPos, setSliderPos] = useState(56);
  const sliderTrackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  // Plan & checkout sheet state
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan-year');
  const [checkoutStep, setCheckoutStep] = useState<'closed' | 'method' | 'qr' | 'success'>('closed');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wechat');
  const [qrCountdown, setQrCountdown] = useState(300);
  const [latestOrder, setLatestOrder] = useState<OrderRecord | null>(null);
  const timerRef = useRef<number | null>(null);

  // Redeem state
  const [codeInput, setCodeInput] = useState('');
  const [redeemError, setRedeemError] = useState('');
  const [voucher, setVoucher] = useState<VoucherState | null>(null);

  const selectedPlan =
    MEMBERSHIP_PLANS.find((p) => p.id === selectedPlanId) ?? MEMBERSHIP_PLANS[2];
  const compareItem = PRO_COMPARE_ITEMS[compareIdx] ?? PRO_COMPARE_ITEMS[0];
  const isLifetime =
    profile.tier === '永久 PRO' || profile.expireDate === LIFETIME_EXPIRE_DATE;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (voucher) setVoucher(null);
        else if (checkoutStep !== 'closed') setCheckoutStep('closed');
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [checkoutStep, onClose, voucher]);

  useEffect(() => {
    if (checkoutStep !== 'qr') {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    setQrCountdown(300);
    timerRef.current = window.setInterval(() => {
      setQrCountdown((prev) => {
        if (prev <= 1) {
          if (timerRef.current !== null) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [checkoutStep]);

  const updateSliderFromClientX = (clientX: number) => {
    const rect = sliderTrackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.min(92, Math.max(8, pct)));
  };

  const handleSliderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSliderFromClientX(e.clientX);
  };

  const handleSliderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateSliderFromClientX(e.clientX);
  };

  const handleSliderPointerUp = () => {
    draggingRef.current = false;
  };

  const handleConfirmPaid = () => {
    const order = onCompleteOrder(selectedPlan, paymentMethod);
    setLatestOrder(order);
    setCheckoutStep('success');
  };

  const handleShowOrderVoucher = () => {
    if (!latestOrder) return;
    setCheckoutStep('closed');
    setVoucher({
      title: `Meridian ${latestOrder.planName}`,
      subtitle: `${latestOrder.method === 'wechat' ? '微信支付' : '支付宝'} · ¥${latestOrder.amountYuan}（本地演示订单）`,
      code: latestOrder.id,
      expireAfter: latestOrder.expireAfter,
      accentLabel: selectedPlan.isLifetime ? 'LIFETIME PRO' : 'MERIDIAN PRO',
    });
  };

  const handleSubmitRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    setRedeemError('');
    const trimmed = codeInput.trim();
    if (!trimmed) {
      setRedeemError('请输入激活码或点击下方演示码快速填充');
      return;
    }
    const res = onRedeemCode(trimmed);
    if (!res.ok || !res.record) {
      setRedeemError(res.error ?? '激活码无效或已被使用');
      return;
    }
    setCodeInput('');
    setVoucher({
      title: res.record.label,
      subtitle: '激活码兑换成功 · 权益已即时到账（本地演示）',
      code: res.record.code,
      expireAfter: res.record.expireAfter,
      accentLabel: res.record.isLifetime ? 'LIFETIME PRO' : 'REDEEMED',
    });
  };

  const combinedHistory = useMemo(() => {
    const list: Array<
      | { kind: 'order'; id: string; time: number; data: OrderRecord }
      | { kind: 'redeem'; id: string; time: number; data: RedeemRecord }
    > = [
      ...orders.map((data) => ({ kind: 'order' as const, id: data.id, time: data.createdAt, data })),
      ...redeemRecords.map((data) => ({
        kind: 'redeem' as const,
        id: data.id,
        time: data.redeemedAt,
        data,
      })),
    ];
    return list.sort((a, b) => b.time - a.time);
  }, [orders, redeemRecords]);

  return (
    <div
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-center justify-center bg-black/82 p-3 sm:p-5 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="会员充值与兑换中心"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mdn-glass-panel mdn-sheet-in flex max-h-[92vh] w-full max-w-[1060px] flex-col overflow-hidden rounded-[30px] border border-white/15">
        {/* Header */}
        <div className="mdn-aurora relative border-b border-white/10 px-5 pb-4 pt-5 sm:px-8 sm:pt-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭会员中心"
            className="mdn-glass-btn absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col gap-3 pr-10 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mdn-gold-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--mdn-gold-light)]">
                <Crown className="h-3.5 w-3.5" />
                <span>Meridian Pro · 演示中心</span>
              </div>
              <h2 className="mt-2 font-[var(--mdn-font-display)] text-[22px] font-bold text-white sm:text-[26px]">
                会员订阅与兑换中心
              </h2>
              <p className="mt-0.5 text-[12.5px] text-white/60">
                当前身份：<strong className="text-[var(--mdn-gold-light)]">{profile.tier}</strong> · 有效期：{profile.expireDate}（本地模拟，不产生真实扣款）
              </p>
            </div>
            <div className="shrink-0">
              <LucianTabs
                options={MAIN_TABS}
                value={tab}
                onChange={setTab}
                ariaLabel="会员中心标签"
              />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="mdn-no-scrollbar flex-1 overflow-y-auto p-5 sm:p-8">
          {/* TAB 1: DIRECT RECHARGE + INTERACTIVE FREE VS PRO SLIDER */}
          {tab === 'recharge' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Pane: Free vs PRO draggable comparison slider */}
              <div className="flex flex-col gap-4 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-white/90">
                    标准版 vs PRO 交互对比
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-white/50">
                    <MoveHorizontal className="h-3.5 w-3.5" />
                    左右拖动分割线
                  </span>
                </div>

                {/* Feature selector chips */}
                <div className="mdn-no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                  {PRO_COMPARE_ITEMS.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCompareIdx(idx)}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                        idx === compareIdx
                          ? 'bg-white text-[#111]'
                          : 'bg-white/[0.06] text-white/70 hover:bg-white/[0.12] hover:text-white'
                      }`}
                    >
                      {item.tabLabel}
                    </button>
                  ))}
                </div>

                {/* Draggable split comparison viewport */}
                <div
                  ref={sliderTrackRef}
                  onPointerDown={handleSliderPointerDown}
                  onPointerMove={handleSliderPointerMove}
                  onPointerUp={handleSliderPointerUp}
                  onPointerCancel={handleSliderPointerUp}
                  className="relative h-[300px] cursor-ew-resize select-none overflow-hidden rounded-[22px] border border-white/12 bg-[#0c0d11] touch-none sm:h-[332px]"
                >
                  {/* Base Layer: PRO Side (Right) */}
                  <div
                    className="absolute inset-0 flex flex-col justify-between p-5"
                    style={{
                      background: `radial-gradient(circle at 82% 18%, ${compareItem.accent}3d 0%, transparent 56%), linear-gradient(135deg, #161822 0%, #0b0c10 100%)`,
                    }}
                  >
                    <div className="flex justify-end">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-[#111]"
                        style={{ backgroundColor: compareItem.accent }}
                      >
                        <Sparkles className="h-3 w-3" />
                        {compareItem.proLabel}
                      </span>
                    </div>
                    <div className="ml-auto max-w-[78%] text-right">
                      <h3 className="text-[19px] font-bold text-white">{compareItem.title}</h3>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/80">
                        {compareItem.proSummary}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {compareItem.proMetrics.map((m) => (
                        <div
                          key={m.label}
                          className="rounded-[12px] border border-white/12 bg-white/[0.08] p-2.5 text-center backdrop-blur-sm"
                        >
                          <p className="text-[10.5px] text-white/55">{m.label}</p>
                          <p
                            className="mt-0.5 text-[12.5px] font-bold"
                            style={{ color: compareItem.accent }}
                          >
                            {m.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Clipped Layer: FREE Side (Left) */}
                  <div
                    className="absolute inset-0 flex flex-col justify-between bg-[#111214]/95 p-5"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    <div className="flex justify-start">
                      <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-white/65">
                        {compareItem.freeLabel}
                      </span>
                    </div>
                    <div className="max-w-[78%] text-left">
                      <h3 className="text-[19px] font-bold text-white/75">{compareItem.title}</h3>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/50">
                        {compareItem.freeSummary}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {compareItem.freeMetrics.map((m) => (
                        <div
                          key={m.label}
                          className="rounded-[12px] border border-white/10 bg-white/[0.03] p-2.5 text-center"
                        >
                          <p className="text-[10.5px] text-white/40">{m.label}</p>
                          <p className="mt-0.5 text-[12.5px] font-medium text-white/65">{m.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Divider Line & Handle */}
                  <div
                    className="pointer-events-none absolute inset-y-0 w-[2px] bg-white/85 shadow-[0_0_14px_rgba(255,255,255,0.65)]"
                    style={{ left: `${sliderPos}%` }}
                  >
                    <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#111] shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
                      <MoveHorizontal className="h-4 w-4" />
                    </div>
                  </div>
                </div>

                {/* Accessible range slider synced with pointer drag */}
                <input
                  type="range"
                  min={8}
                  max={92}
                  value={Math.round(sliderPos)}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  aria-label="调整标准版与 PRO 对比滑块"
                  className="w-full accent-[var(--mdn-gold)]"
                />
              </div>

              {/* Right Pane: Plan Cards + Trial Card + Checkout Button */}
              <div className="flex flex-col gap-4 lg:col-span-6">
                <div className="grid grid-cols-2 gap-3">
                  {MEMBERSHIP_PLANS.map((plan) => {
                    const active = plan.id === selectedPlanId;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`relative flex flex-col rounded-[20px] border p-4 text-left transition-all ${
                          active
                            ? 'border-[var(--mdn-gold)] bg-[var(--mdn-gold-soft)] shadow-[0_0_0_1px_rgba(212,175,55,0.45)]'
                            : 'border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.07]'
                        }`}
                      >
                        {plan.badge && (
                          <span
                            className={`absolute -top-2.5 right-3 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                              plan.highlight
                                ? 'bg-[var(--mdn-gold)] text-[#111]'
                                : 'bg-white/15 text-white'
                            }`}
                          >
                            {plan.badge}
                          </span>
                        )}
                        <span className="text-[14px] font-bold text-white">{plan.name}</span>
                        <div className="mt-2 flex items-baseline gap-1.5">
                          <span className="mdn-tabular text-[26px] font-bold leading-none text-white">
                            ¥{plan.priceYuan}
                          </span>
                          {plan.originalPriceYuan && (
                            <span className="mdn-tabular text-[12px] text-white/40 line-through">
                              ¥{plan.originalPriceYuan}
                            </span>
                          )}
                        </div>
                        <span className="mt-1.5 text-[11.5px] text-white/55">
                          {plan.isLifetime ? '一次买断 · 永久有效' : `${plan.days} 天会员权益`}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected plan perks */}
                <div className="rounded-[18px] border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-[13px] font-semibold text-white">
                    {selectedPlan.name} · 权益清单
                  </p>
                  <p className="mt-1 text-[12px] text-white/55">{selectedPlan.description}</p>
                  <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {selectedPlan.perks.map((perk) => (
                      <li key={perk} className="flex items-center gap-2 text-[12.5px] text-white/80">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[var(--mdn-gold-light)]" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutStep('method')}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E6C66A] to-[#C89B2D] text-[15px] font-bold text-[#111] shadow-[0_12px_30px_rgba(212,175,55,0.28)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
                >
                  <Crown className="h-4 w-4" />
                  <span>
                    立即开通 {selectedPlan.name}（¥{selectedPlan.priceYuan} · 演示）
                  </span>
                </button>

                {/* One-time 7-day Trial Card */}
                {!trialClaimed && !isLifetime && (
                  <div className="flex items-center justify-between gap-3 rounded-[18px] border border-[#0A84FF]/30 bg-[#0A84FF]/10 px-4 py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Gift className="h-5 w-5 shrink-0 text-[#5AC8FA]" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-white">
                          新用户 7 天 PRO 免费体验卡
                        </p>
                        <p className="truncate text-[11.5px] text-white/60">
                          每个浏览器环境限领一次，即时延长有效期
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onClaimTrial}
                      className="shrink-0 rounded-full bg-[#0A84FF] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#3399FF]"
                    >
                      免费领取
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: REDEEM / ACTIVATION CODE CENTER */}
          {tab === 'redeem' && (
            <div className="mx-auto max-w-xl py-3">
              <div className="rounded-[24px] border border-white/12 bg-white/[0.04] p-6 sm:p-8">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--mdn-gold-soft)] text-[var(--mdn-gold-light)]">
                    <Ticket className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-[19px] font-bold text-white">激活码 / 权益卡兑换</h3>
                    <p className="text-[12.5px] text-white/55">
                      输入演示激活码即可延长会员有效期或解锁永久 PRO
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmitRedeem} className="mt-6 space-y-3">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => {
                      setCodeInput(e.target.value.toUpperCase());
                      setRedeemError('');
                    }}
                    placeholder="例如：MERIDIAN-PRO-30"
                    className="h-12 w-full rounded-[16px] border border-white/15 bg-black/30 px-4 font-mono text-[15px] tracking-wider text-white placeholder-white/30 focus:border-[var(--mdn-gold)] focus:outline-none"
                  />
                  {redeemError && (
                    <p role="alert" className="text-[12.5px] text-[#FF8B82]">
                      {redeemError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-[14px] font-semibold text-[#111] transition-transform hover:scale-[1.01]"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>立即兑换并展示凭证</span>
                  </button>
                </form>

                {/* Demo quick-fill chips */}
                <div className="mt-6 border-t border-white/10 pt-5">
                  <p className="mb-3 text-[12px] font-medium text-white/50">
                    点击快速填入演示激活码（每码限兑一次）：
                  </p>
                  <div className="space-y-2">
                    {DEMO_REDEEM_CODES.map((item) => {
                      const used = redeemRecords.some(
                        (r) => r.code.toUpperCase() === item.code.toUpperCase()
                      );
                      return (
                        <button
                          key={item.code}
                          type="button"
                          disabled={used}
                          onClick={() => {
                            setCodeInput(item.code);
                            setRedeemError('');
                          }}
                          className="flex w-full items-center justify-between rounded-[14px] border border-white/10 bg-white/[0.03] px-4 py-2.5 text-left transition-colors hover:border-[var(--mdn-gold)]/50 hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <div>
                            <p className="font-mono text-[13px] font-semibold text-[var(--mdn-gold-light)]">
                              {item.code}
                            </p>
                            <p className="text-[11.5px] text-white/55">{item.label}</p>
                          </div>
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/80">
                            {used ? '已兑换' : item.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ORDER & REDEEM HISTORY */}
          {tab === 'history' && (
            <div className="mx-auto max-w-2xl">
              {combinedHistory.length === 0 ? (
                <div className="py-14 text-center text-white/45">
                  <ReceiptText className="mx-auto h-9 w-9 opacity-40" />
                  <p className="mt-3 text-[14px]">暂无订单或激活码兑换记录</p>
                  <p className="mt-1 text-[12px]">可在「会员直冲」或「激活码充值」中体验演示流程</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {combinedHistory.map((entry) => {
                    if (entry.kind === 'order') {
                      const o = entry.data;
                      return (
                        <div
                          key={entry.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-white/10 bg-white/[0.04] p-4"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mdn-gold-soft)] text-[var(--mdn-gold-light)]">
                              <Crown className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-[14px] font-semibold text-white">
                                开通 · {o.planName}
                              </p>
                              <p className="mdn-tabular mt-0.5 text-[11.5px] text-white/50">
                                {o.id} · {o.method === 'wechat' ? '微信支付' : '支付宝'} ·{' '}
                                {formatShortDateTime(o.createdAt)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="mdn-tabular text-[15px] font-bold text-white">
                              ¥{o.amountYuan}
                            </p>
                            <p className="text-[11px] text-[#69EB88]">至 {o.expireAfter}</p>
                          </div>
                        </div>
                      );
                    }
                    const r = entry.data;
                    return (
                      <div
                        key={entry.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-white/10 bg-white/[0.04] p-4"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0A84FF]/15 text-[#5AC8FA]">
                            <Ticket className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-[14px] font-semibold text-white">
                              兑换 · {r.label}
                            </p>
                            <p className="mdn-tabular mt-0.5 font-mono text-[11.5px] text-white/50">
                              {r.code} · {formatShortDateTime(r.redeemedAt)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[12.5px] font-semibold text-[#5AC8FA]">
                            {r.isLifetime ? '永久 PRO' : `+${r.daysAdded} 天`}
                          </p>
                          <p className="text-[11px] text-[#69EB88]">至 {r.expireAfter}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* CHECKOUT SHEET (Payment Method -> Demo QR -> Success) */}
      {checkoutStep !== 'closed' && (
        <div
          className="mdn-fade-in fixed inset-0 z-[10] flex items-end justify-center bg-black/70 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCheckoutStep('closed');
          }}
        >
          <div className="mdn-glass-panel mdn-sheet-in w-full max-w-[400px] rounded-t-[28px] border border-white/15 p-6 sm:rounded-[28px]">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-white">
                {checkoutStep === 'method' && '选择支付方式（演示）'}
                {checkoutStep === 'qr' && '扫码完成演示支付'}
                {checkoutStep === 'success' && '演示订单已完成'}
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutStep('closed')}
                aria-label="关闭收银台"
                className="mdn-glass-btn flex h-8 w-8 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {checkoutStep === 'method' && (
              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between rounded-[16px] bg-white/[0.06] px-4 py-3">
                  <span className="text-[13.5px] text-white/75">{selectedPlan.name}</span>
                  <span className="mdn-tabular text-[22px] font-bold text-[var(--mdn-gold-light)]">
                    ¥{selectedPlan.priceYuan}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('wechat')}
                    className={`flex w-full items-center justify-between rounded-[16px] border px-4 py-3.5 transition-colors ${
                      paymentMethod === 'wechat'
                        ? 'border-[#30D158] bg-[#30D158]/12'
                        : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <span className="flex items-center gap-3 text-[14px] font-semibold text-white">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#30D158] text-[12px] font-bold text-[#111]">
                        微
                      </span>
                      微信支付
                    </span>
                    {paymentMethod === 'wechat' && <Check className="h-4 w-4 text-[#69EB88]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('alipay')}
                    className={`flex w-full items-center justify-between rounded-[16px] border px-4 py-3.5 transition-colors ${
                      paymentMethod === 'alipay'
                        ? 'border-[#0A84FF] bg-[#0A84FF]/12'
                        : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <span className="flex items-center gap-3 text-[14px] font-semibold text-white">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A84FF] text-[12px] font-bold text-white">
                        支
                      </span>
                      支付宝
                    </span>
                    {paymentMethod === 'alipay' && <Check className="h-4 w-4 text-[#5AC8FA]" />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutStep('qr')}
                  className="h-11 w-full rounded-full bg-white text-[14px] font-semibold text-[#111]"
                >
                  生成演示收款码
                </button>
              </div>
            )}

            {checkoutStep === 'qr' && (
              <div className="mt-5 flex flex-col items-center text-center">
                <div className="rounded-[20px] bg-white p-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
                  <svg
                    viewBox="0 0 21 21"
                    className="h-44 w-44"
                    role="img"
                    aria-label="演示支付二维码占位图"
                  >
                    <rect width="21" height="21" fill="#ffffff" />
                    {DEMO_QR_MODULES.map((filled, idx) =>
                      filled ? (
                        <rect
                          key={idx}
                          x={idx % 21}
                          y={Math.floor(idx / 21)}
                          width={0.92}
                          height={0.92}
                          rx={0.18}
                          fill={paymentMethod === 'wechat' ? '#124a24' : '#0b3569'}
                        />
                      ) : null
                    )}
                  </svg>
                </div>
                <p className="mdn-tabular mt-3 text-[13px] text-white/75">
                  请使用{paymentMethod === 'wechat' ? '微信' : '支付宝'}扫码 · 剩余{' '}
                  <span className="font-semibold text-[var(--mdn-gold-light)]">
                    {formatCountdown(qrCountdown)}
                  </span>
                </p>
                <p className="mt-1 text-[11.5px] text-white/45">
                  本地模拟二维码，不会触发真实扣款，点击下方按钮体验到账效果。
                </p>
                <button
                  type="button"
                  onClick={handleConfirmPaid}
                  className="mt-4 h-11 w-full rounded-full bg-gradient-to-r from-[#E6C66A] to-[#C89B2D] text-[14px] font-bold text-[#111]"
                >
                  我已完成支付（演示）
                </button>
              </div>
            )}

            {checkoutStep === 'success' && latestOrder && (
              <div className="mt-5 flex flex-col items-center text-center">
                <CheckCircle2 className="h-14 w-14 text-[#30D158]" />
                <h4 className="mt-3 text-[19px] font-bold text-white">
                  {latestOrder.planName} 已生效
                </h4>
                <p className="mt-1 text-[13px] text-white/60">
                  有效期更新至 {latestOrder.expireAfter}
                </p>
                <button
                  type="button"
                  onClick={handleShowOrderVoucher}
                  className="mt-5 h-11 w-full rounded-full bg-white text-[14px] font-semibold text-[#111]"
                >
                  查看专属会员凭证卡
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STAR-CONSTELLATION METALLIC MEMBERSHIP VOUCHER CARD REVEAL */}
      {voucher && (
        <div
          className="mdn-fade-in fixed inset-0 z-[20] flex items-center justify-center bg-black/82 p-5 backdrop-blur-lg"
          onClick={(e) => {
            if (e.target === e.currentTarget) setVoucher(null);
          }}
        >
          <div className="mdn-sheet-in relative w-full max-w-[440px] overflow-hidden rounded-[28px] border border-[var(--mdn-gold)]/45 p-7 shadow-[0_28px_80px_rgba(212,175,55,0.25)]"
            style={{
              background:
                'radial-gradient(circle at 20% 15%, rgba(212,175,55,0.34) 0%, transparent 48%), radial-gradient(circle at 85% 85%, rgba(10,132,255,0.24) 0%, transparent 52%), linear-gradient(145deg, #1a1712 0%, #0d0e14 60%, #151109 100%)',
            }}
          >
            {/* Subtle decorative star constellation SVG */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
              viewBox="0 0 400 260"
            >
              <g stroke="rgba(230,198,106,0.35)" strokeWidth="0.7" fill="none">
                <path d="M40 50 L110 38 L175 76 L265 44 L340 82" />
                <path d="M60 205 L145 170 L225 215 L325 180" />
              </g>
              <g fill="#F0D78C">
                <circle cx="40" cy="50" r="2" />
                <circle cx="110" cy="38" r="1.5" />
                <circle cx="175" cy="76" r="2.2" />
                <circle cx="265" cy="44" r="1.5" />
                <circle cx="340" cy="82" r="2" />
                <circle cx="60" cy="205" r="1.6" />
                <circle cx="145" cy="170" r="2" />
                <circle cx="225" cy="215" r="1.5" />
                <circle cx="325" cy="180" r="2.2" />
              </g>
            </svg>

            <div className="relative flex items-start justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--mdn-gold)]/50 bg-black/35 px-3 py-1 text-[10.5px] font-bold tracking-[0.18em] text-[var(--mdn-gold-light)]">
                <Crown className="h-3 w-3" />
                {voucher.accentLabel}
              </span>
              <button
                type="button"
                onClick={() => setVoucher(null)}
                aria-label="关闭凭证卡"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mt-8">
              <p className="text-[11px] tracking-[0.22em] text-white/45">MERIDIAN CINEMA PASS</p>
              <h3 className="mt-1.5 font-[var(--mdn-font-display)] text-[26px] font-bold text-[#F7E3A3]">
                {voucher.title}
              </h3>
              <p className="mt-1 text-[12.5px] text-white/70">{voucher.subtitle}</p>
            </div>

            <div className="relative mt-8 flex items-end justify-between border-t border-white/12 pt-4 text-[12px]">
              <div>
                <p className="text-white/45">凭证编号</p>
                <p className="mdn-tabular mt-0.5 font-mono text-[12.5px] font-semibold text-white/90">
                  {voucher.code}
                </p>
              </div>
              <div className="text-right">
                <p className="text-white/45">有效期至</p>
                <p className="mdn-tabular mt-0.5 font-semibold text-[var(--mdn-gold-light)]">
                  {voucher.expireAfter}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
