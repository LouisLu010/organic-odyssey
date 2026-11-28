import { useEffect, useRef, useState } from 'react';
import { Crosshair, Sparkles } from 'lucide-react';
import { ENERGY_TARGET, energyAt } from '../game/engine';

export function EnergyControl({
  onStop,
  onCancel,
}: {
  onStop: (energy: number) => void;
  onCancel: () => void;
}) {
  const needle = useRef<HTMLSpanElement>(null);
  const meter = useRef<HTMLDivElement>(null);
  const number = useRef<HTMLSpanElement>(null);
  const started = useRef(0);
  const value = useRef(0);
  const stopped = useRef(false);
  const callback = useRef(onStop);
  const [assisted, setAssisted] = useState(false);
  callback.current = onStop;

  useEffect(() => {
    started.current = performance.now();
    let frame = 0;
    const update = () => {
      const elapsed = performance.now() - started.current;
      value.current = assisted ? ENERGY_TARGET : energyAt(elapsed);
      if (needle.current) needle.current.style.left = `${value.current * 100}%`;
      if (number.current)
        number.current.textContent = `${Math.round(value.current * 100)}`.padStart(2, '0');
      if (meter.current) meter.current.dataset.energy = value.current.toFixed(3);
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    const keydown = (event: KeyboardEvent) => {
      if (
        (event.code === 'Space' ||
          (event.code === 'Enter' && !(event.target instanceof HTMLButtonElement))) &&
        !event.repeat &&
        !stopped.current
      ) {
        event.preventDefault();
        stopped.current = true;
        callback.current(value.current);
      }
    };
    window.addEventListener('keydown', keydown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', keydown);
    };
  }, [assisted]);

  const stop = () => {
    if (!stopped.current) {
      stopped.current = true;
      callback.current(value.current);
    }
  };
  return (
    <div className="energy-control" role="region" aria-label="控制反应能量">
      <div className="energy-copy">
        <div>
          <Crosshair size={20} />
          <h3>在对的瞬间，成键。</h3>
        </div>
        <p>
          光标进入绿色区域时，按下 <kbd>Space</kbd> 或点击锁定。中心亮区可获得完美连击。
        </p>
      </div>
      <div className="energy-meter" ref={meter} data-testid="energy-meter">
        <div className="energy-scale">
          <span>低能量</span>
          <b>
            <span ref={number}>00</span>
            <small> / 100</small>
          </b>
          <span>高能量</span>
        </div>
        <div className="meter-track">
          <span className="success-zone" />
          <span className="perfect-zone" />
          <span className="energy-needle" ref={needle} />
        </div>
        <div className="meter-labels">
          <span>等待时机</span>
          <span>完美成键区</span>
          <span>小心过载</span>
        </div>
      </div>
      <div className="energy-actions">
        <button className="primary-button" onClick={stop}>
          <Crosshair size={20} />
          锁定能量
        </button>
        <div>
          <button
            className={`text-button ${assisted ? 'active' : ''}`}
            aria-pressed={assisted}
            onClick={() => setAssisted((v) => !v)}
          >
            <Sparkles size={13} />
            {assisted ? '稳定辅助已开启' : '开启稳定辅助'}
          </button>
          <button className="text-button" onClick={onCancel}>
            取消
          </button>
        </div>
      </div>
    </div>
  );
}
