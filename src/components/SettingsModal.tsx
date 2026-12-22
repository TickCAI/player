import React, { useEffect, useState } from 'react';
import { Keyboard, Palette, PlayCircle, MessageSquareText, X } from 'lucide-react';
import type { AppSettings } from '../types/media';

interface SettingsModalProps {
  settings: AppSettings;
  initialTab?: 'appearance' | 'playback' | 'danmaku' | 'hotkeys';
  onChange: (next: AppSettings) => void;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: 'Space', desc: '播放 / 暂停' },
  { key: '← / →', desc: '快退 / 快进 10 秒' },
  { key: 'M', desc: '静音 / 取消静音' },
  { key: 'F', desc: '进入 / 退出全屏' },
  { key: 'I', desc: '显示 / 隐藏播放统计信息' },
  { key: '?', desc: '打开快捷键面板' },
  { key: '⌘K / Ctrl+K', desc: '打开全局搜索' },
  { key: 'Esc', desc: '退出播放或关闭弹窗' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  initialTab = 'appearance',
  onChange,
  onClose,
}) => {
  const [tab, setTab] = useState<'appearance' | 'playback' | 'danmaku' | 'hotkeys'>(initialTab);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div
      className="mdn-fade-in fixed inset-0 z-[var(--mdn-z-overlay)] flex items-center justify-center bg-black/78 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="设置与快捷键"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mdn-glass-panel mdn-sheet-in flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-[26px]">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="font-[var(--mdn-font-display)] text-[20px] font-bold text-white">
            系统设置
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="mdn-glass-btn flex h-9 w-9 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 flex-col overflow-hidden sm:flex-row">
          <nav className="flex gap-1 border-b border-white/10 p-3 sm:w-44 sm:flex-col sm:border-b-0 sm:border-r">
            {(
              [
                { id: 'appearance', label: '外观', icon: Palette },
                { id: 'playback', label: '播放', icon: PlayCircle },
                { id: 'danmaku', label: '弹幕', icon: MessageSquareText },
                { id: 'hotkeys', label: '快捷键', icon: Keyboard },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                data-active={tab === id ? 'true' : 'false'}
                onClick={() => setTab(id)}
                className="mdn-dd-item flex shrink-0 items-center gap-2.5 rounded-[12px] px-3 py-2 text-[13.5px] font-medium"
              >
                <Icon className="h-4 w-4" />
                <span className="whitespace-nowrap">{label}</span>
              </button>
            ))}
          </nav>

          <div className="mdn-no-scrollbar flex-1 space-y-5 overflow-y-auto p-6">
            {tab === 'appearance' && (
              <>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">液态玻璃强度</p>
                    <p className="text-[12px] text-white/50">低配设备可选择轻量模式提升流畅度</p>
                  </div>
                  <div className="mdn-glass inline-flex rounded-full p-0.5">
                    {(
                      [
                        { id: 'standard', label: '标准' },
                        { id: 'high', label: '增强' },
                        { id: 'lite', label: '轻量' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => update('glassIntensity', opt.id)}
                        className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                          settings.glassIntensity === opt.id ? 'bg-white/95 text-[#111]' : 'text-white/70'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">放映厅默认海报方向</p>
                    <p className="text-[12px] text-white/50">控制媒体库海报墙默认卡片比例</p>
                  </div>
                  <div className="mdn-glass inline-flex rounded-full p-0.5">
                    <button
                      type="button"
                      onClick={() => update('defaultOrientation', 'portrait')}
                      className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                        settings.defaultOrientation === 'portrait' ? 'bg-white/95 text-[#111]' : 'text-white/70'
                      }`}
                    >
                      竖版 3:4
                    </button>
                    <button
                      type="button"
                      onClick={() => update('defaultOrientation', 'landscape')}
                      className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                        settings.defaultOrientation === 'landscape' ? 'bg-white/95 text-[#111]' : 'text-white/70'
                      }`}
                    >
                      横版 16:9
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">极简海报墙</p>
                    <p className="text-[12px] text-white/50">隐藏卡片底部文字与评分，悬停显示片名</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => update('minimalPoster', !settings.minimalPoster)}
                    className={`h-7 w-12 rounded-full p-0.5 transition-colors ${
                      settings.minimalPoster ? 'bg-[var(--mdn-gold)]' : 'bg-white/20'
                    }`}
                    aria-pressed={settings.minimalPoster}
                  >
                    <span
                      className={`block h-6 w-6 rounded-full bg-white transition-transform ${
                        settings.minimalPoster ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">显示服务器地址</p>
                    <p className="text-[12px] text-white/50">在「我的资源」菜单中显示 URL</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => update('showServerUrls', !settings.showServerUrls)}
                    className={`h-7 w-12 rounded-full p-0.5 transition-colors ${
                      settings.showServerUrls ? 'bg-[var(--mdn-gold)]' : 'bg-white/20'
                    }`}
                    aria-pressed={settings.showServerUrls}
                  >
                    <span
                      className={`block h-6 w-6 rounded-full bg-white transition-transform ${
                        settings.showServerUrls ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">详情页环境背景模糊</p>
                    <p className="text-[12px] text-white/50">在影片详情页背景上应用高斯柔焦沉浸效果</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => update('ambientBlur', !settings.ambientBlur)}
                    className={`h-7 w-12 rounded-full p-0.5 transition-colors ${
                      settings.ambientBlur ? 'bg-[var(--mdn-gold)]' : 'bg-white/20'
                    }`}
                    aria-pressed={settings.ambientBlur}
                  >
                    <span
                      className={`block h-6 w-6 rounded-full bg-white transition-transform ${
                        settings.ambientBlur ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">减弱动态效果</p>
                    <p className="text-[12px] text-white/50">关闭背景推拉与呼吸动效</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => update('reduceMotion', !settings.reduceMotion)}
                    className={`h-7 w-12 rounded-full p-0.5 transition-colors ${
                      settings.reduceMotion ? 'bg-[var(--mdn-gold)]' : 'bg-white/20'
                    }`}
                    aria-pressed={settings.reduceMotion}
                  >
                    <span
                      className={`block h-6 w-6 rounded-full bg-white transition-transform ${
                        settings.reduceMotion ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </>
            )}

            {tab === 'playback' && (
              <>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">HDR 与画质增强预设</p>
                    <p className="text-[12px] text-white/50">复用杜比修复、HDR 提亮与动漫锐化管线</p>
                  </div>
                  <select
                    value={settings.hdrPreset}
                    onChange={(e) =>
                      update('hdrPreset', e.target.value as AppSettings['hdrPreset'])
                    }
                    className="mdn-glass h-9 rounded-full px-3 text-[12.5px] text-white focus:outline-none"
                  >
                    <option value="standard" className="bg-[#141213]">标准直出</option>
                    <option value="hdr-enhance" className="bg-[#141213]">HDR 暗部增强</option>
                    <option value="dovi-fix" className="bg-[#141213]">Dolby Vision 色彩修正</option>
                    <option value="anime" className="bg-[#141213]">动漫线条锐化</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">默认播放倍速</p>
                  </div>
                  <select
                    value={settings.defaultSpeed}
                    onChange={(e) => update('defaultSpeed', Number(e.target.value))}
                    className="mdn-glass mdn-tabular h-9 rounded-full px-3 text-[12.5px] text-white focus:outline-none"
                  >
                    {[0.75, 1, 1.25, 1.5, 2].map((s) => (
                      <option key={s} value={s} className="bg-[#141213]">
                        {s}x
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">默认字幕模式</p>
                  </div>
                  <select
                    value={settings.defaultSubtitle}
                    onChange={(e) =>
                      update('defaultSubtitle', e.target.value as AppSettings['defaultSubtitle'])
                    }
                    className="mdn-glass h-9 rounded-full px-3 text-[12.5px] text-white focus:outline-none"
                  >
                    <option value="both" className="bg-[#141213]">双语字幕</option>
                    <option value="zh" className="bg-[#141213]">仅中文</option>
                    <option value="en" className="bg-[#141213]">仅 English</option>
                    <option value="off" className="bg-[#141213]">默认关闭</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">显示跳过片头 / 片尾提示</p>
                    <p className="text-[12px] text-white/50">播放剧集时自动浮现快捷跳过按钮</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => update('autoSkipIntro', !settings.autoSkipIntro)}
                    className={`h-7 w-12 rounded-full p-0.5 transition-colors ${
                      settings.autoSkipIntro ? 'bg-[var(--mdn-gold)]' : 'bg-white/20'
                    }`}
                  >
                    <span
                      className={`block h-6 w-6 rounded-full bg-white transition-transform ${
                        settings.autoSkipIntro ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </>
            )}

            {tab === 'danmaku' && (
              <>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">默认开启弹幕</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => update('danmakuDefaultOn', !settings.danmakuDefaultOn)}
                    className={`h-7 w-12 rounded-full p-0.5 transition-colors ${
                      settings.danmakuDefaultOn ? 'bg-[var(--mdn-gold)]' : 'bg-white/20'
                    }`}
                  >
                    <span
                      className={`block h-6 w-6 rounded-full bg-white transition-transform ${
                        settings.danmakuDefaultOn ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="border-t border-white/[0.08] pt-4">
                  <div className="flex justify-between text-[13px]">
                    <span className="text-white">弹幕不透明度</span>
                    <span className="mdn-tabular text-white/60">
                      {Math.round(settings.danmakuOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={1}
                    step={0.05}
                    value={settings.danmakuOpacity}
                    onChange={(e) => update('danmakuOpacity', Number(e.target.value))}
                    className="mdn-range mt-2 h-4 w-full"
                    style={{
                      background: `linear-gradient(90deg, var(--mdn-gold) ${((settings.danmakuOpacity - 0.3) / 0.7) * 100}%, rgba(255,255,255,0.2) 0%)`,
                      backgroundSize: '100% 4px',
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'center',
                    }}
                  />
                </div>

                <div className="border-t border-white/[0.08] pt-4">
                  <div className="flex justify-between text-[13px]">
                    <span className="text-white">弹幕字号</span>
                    <span className="mdn-tabular text-white/60">{settings.danmakuFontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={14}
                    max={24}
                    step={1}
                    value={settings.danmakuFontSize}
                    onChange={(e) => update('danmakuFontSize', Number(e.target.value))}
                    className="mdn-range mt-2 h-4 w-full"
                    style={{
                      background: `linear-gradient(90deg, var(--mdn-gold) ${((settings.danmakuFontSize - 14) / 10) * 100}%, rgba(255,255,255,0.2) 0%)`,
                      backgroundSize: '100% 4px',
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'center',
                    }}
                  />
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
                  <div>
                    <p className="text-[14px] font-medium text-white">弹幕显示区域</p>
                    <p className="text-[12px] text-white/50">控制弹幕轨道覆盖画面的垂直范围</p>
                  </div>
                  <div className="mdn-glass inline-flex rounded-full p-0.5">
                    {(
                      [
                        { id: 'top', label: '顶部 1/3' },
                        { id: 'half', label: '半屏' },
                        { id: 'full', label: '全屏' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => update('danmakuArea', opt.id)}
                        className={`rounded-full px-3 py-1 text-[12px] font-medium ${
                          settings.danmakuArea === opt.id ? 'bg-white/95 text-[#111]' : 'text-white/70'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === 'hotkeys' && (
              <div className="divide-y divide-white/[0.07]">
                {SHORTCUTS.map((sc) => (
                  <div key={sc.key} className="flex items-center justify-between py-3 text-[13.5px]">
                    <span className="text-white/80">{sc.desc}</span>
                    <kbd className="mdn-tabular rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[12px] text-white">
                      {sc.key}
                    </kbd>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
