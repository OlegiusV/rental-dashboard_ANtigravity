"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { format, isToday, differenceInCalendarDays } from 'date-fns';
import { ru } from 'date-fns/locale';

interface HouseData {
  id: string;
  name: string;
  shortName: string;
  color: string;
}

interface CalendarClientProps {
  activeBookings: any[];
  daysStr: string[];
  housesData: HouseData[];
  cellWidth: number;
  startOfSeasonStr: string;
}

export default function CalendarClient({ activeBookings, daysStr, housesData, startOfSeasonStr }: CalendarClientProps) {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const days = daysStr.map(d => new Date(d));
  const bookings = activeBookings.map(b => ({
    ...b,
    start: new Date(b.start),
    end: new Date(b.end),
  }));

  const scrollToToday = useCallback((smooth = false) => {
    const container = scrollRef.current;
    if (!container) return;
    const todayEl = container.querySelector('#today-column') as HTMLElement | null;
    const stickyHeader = container.querySelector('#sticky-house-header') as HTMLElement | null;

    if (todayEl) {
      const stickyWidth = stickyHeader ? stickyHeader.offsetWidth : 100;
      const visibleWidth = Math.max(100, container.clientWidth - stickyWidth);
      const targetLeft = todayEl.offsetLeft - stickyWidth - visibleWidth / 2 + todayEl.offsetWidth / 2;
      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: smooth ? 'smooth' : 'auto',
      });
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollToToday(false);
    }, 150);
    return () => clearTimeout(timer);
  }, [daysStr, scrollToToday, isFullScreen]);

  useEffect(() => {
    if (isFullScreen || selectedBooking) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [isFullScreen, selectedBooking]);

  const containerStyle = isFullScreen
    ? {
        position: 'fixed' as const,
        inset: 0,
        background: 'var(--bg-color)',
        zIndex: 9999,
        padding: 'calc(0.85rem + env(safe-area-inset-top, 0px)) 0.85rem calc(0.85rem + env(safe-area-inset-bottom, 0px))',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column' as const,
      }
    : {};

  return (
    <div style={containerStyle}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '0.75rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
          <h1 style={{ fontSize: 'clamp(1.45rem, 5vw, 2rem)', fontWeight: 700, color: '#fff', margin: 0 }}>
            Календарь
          </h1>
          <button
            onClick={() => scrollToToday(true)}
            style={{
              background: 'rgba(59, 130, 246, 0.16)',
              border: '1px solid rgba(59, 130, 246, 0.35)',
              color: '#93c5fd',
              padding: '0.45rem 0.85rem',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 600,
            }}
          >
            Сегодня
          </button>
          <button
            onClick={() => setIsFullScreen(!isFullScreen)}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#fff',
              padding: '0.45rem 0.85rem',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontWeight: 500,
            }}
          >
            {isFullScreen ? 'Свернуть' : 'На весь экран'}
          </button>
        </div>

        {/* Platform legend */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem 1rem', background: 'var(--glass-bg)', padding: '0.6rem 1rem', borderRadius: '0.85rem', border: '1px solid var(--glass-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <div style={{ width: '11px', height: '11px', borderRadius: '3px', background: '#2563eb' }} />
            <span style={{ fontSize: '0.78rem', color: '#fff' }}>Booking</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <div style={{ width: '11px', height: '11px', borderRadius: '3px', background: '#f43f5e' }} />
            <span style={{ fontSize: '0.78rem', color: '#fff' }}>Airbnb</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <div style={{ width: '11px', height: '11px', borderRadius: '3px', background: '#10b981' }} />
            <span style={{ fontSize: '0.78rem', color: '#fff' }}>Campanyon</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <div style={{ width: '11px', height: '11px', borderRadius: '3px', background: '#06b6d4' }} />
            <span style={{ fontSize: '0.78rem', color: '#fff' }}>Vrbo</span>
          </div>
        </div>
      </div>

      {/* Outer card clips rounded corners cleanly; inner div has 0 padding so sticky left:0/top:0 never leaks */}
      <div
        className="glass-panel"
        style={{
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          flexGrow: isFullScreen ? 1 : 0,
        }}
      >
        <div
          ref={scrollRef}
          style={{
            overflowX: 'auto',
            overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
            padding: 0,
            flexGrow: isFullScreen ? 1 : 0,
            maxHeight: isFullScreen ? 'none' : 'calc(100dvh - 180px)',
          }}
        >
          <table style={{ borderCollapse: 'separate', borderSpacing: 0, minWidth: '100%', tableLayout: 'fixed' }}>
            <thead>
              <tr>
                <th
                  id="sticky-house-header"
                  style={{
                    padding: 'var(--cal-house-padding)',
                    width: 'var(--cal-house-col-width)',
                    minWidth: 'var(--cal-house-col-width)',
                    textAlign: 'left',
                    borderBottom: '1px solid var(--border-color)',
                    borderRight: '1px solid var(--border-color)',
                    position: 'sticky',
                    left: 0,
                    top: 0,
                    background: '#1e293b',
                    zIndex: 50,
                    whiteSpace: 'normal',
                    lineHeight: 1.2,
                    fontSize: '0.85rem',
                    boxShadow: '2px 0 8px rgba(0,0,0,0.28)',
                  }}
                >
                  Домик
                </th>
                {days.map(day => {
                  const isTodayDate = isToday(day);
                  return (
                    <th
                      key={day.toISOString()}
                      id={isTodayDate ? 'today-column' : undefined}
                      style={{
                        padding: '0.45rem 0',
                        width: 'var(--cal-cell-width)',
                        minWidth: 'var(--cal-cell-width)',
                        textAlign: 'center',
                        borderBottom: '1px solid var(--border-color)',
                        fontSize: '0.82rem',
                        background: isTodayDate ? '#24344d' : '#1e293b',
                        borderLeft: isTodayDate ? '1px solid rgba(96,165,250,0.45)' : 'none',
                        borderRight: isTodayDate ? '1px solid rgba(96,165,250,0.45)' : '1px solid rgba(255,255,255,0.04)',
                        position: 'sticky',
                        top: 0,
                        zIndex: 30,
                      }}
                    >
                      <div style={{ color: isTodayDate ? '#fff' : 'var(--text-secondary)', fontSize: '0.7rem', marginBottom: '1px', fontWeight: 500, textTransform: 'capitalize' }}>
                        {format(day, 'EEEEEE', { locale: ru })}
                      </div>
                      <div style={{ color: isTodayDate ? '#93c5fd' : 'var(--text-secondary)', fontSize: '0.72rem', textTransform: 'capitalize' }}>
                        {format(day, 'MMM', { locale: ru })}
                      </div>
                      <div style={{ color: '#fff', fontWeight: 700, fontSize: isTodayDate ? '1.05rem' : '0.95rem' }}>
                        {format(day, 'd')}
                      </div>
                      {isTodayDate && (
                        <div style={{ fontSize: '0.55rem', color: 'var(--success)', marginTop: '1px', fontWeight: 700 }}>
                          СЕГОДНЯ
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {housesData.map(house => {
                const houseBookings = bookings.filter(b => b.houseId === house.id);

                return (
                  <tr key={house.id}>
                    <td
                      style={{
                        padding: 'var(--cal-house-padding)',
                        width: 'var(--cal-house-col-width)',
                        minWidth: 'var(--cal-house-col-width)',
                        height: 'var(--cal-row-height)',
                        fontWeight: 600,
                        fontSize: 'var(--cal-house-font)',
                        color: '#fff',
                        position: 'sticky',
                        left: 0,
                        background: '#1e293b',
                        zIndex: 25,
                        borderRight: `4px solid ${house.color}`,
                        borderBottom: '1px solid var(--glass-border)',
                        whiteSpace: 'normal',
                        wordBreak: 'break-word',
                        lineHeight: 1.2,
                        boxShadow: '2px 0 8px rgba(0,0,0,0.28)',
                      }}
                    >
                      {house.shortName}
                    </td>

                    {days.map((day, dayIndex) => {
                      const isTodayDate = isToday(day);

                      return (
                        <td
                          key={day.toISOString()}
                          style={{
                            padding: 0,
                            width: 'var(--cal-cell-width)',
                            minWidth: 'var(--cal-cell-width)',
                            borderBottom: '1px solid var(--glass-border)',
                            borderRight: isTodayDate ? '1px solid rgba(96,165,250,0.35)' : '1px solid var(--glass-border)',
                            borderLeft: isTodayDate ? '1px solid rgba(96,165,250,0.35)' : 'none',
                            background: isTodayDate ? 'rgba(59, 130, 246, 0.06)' : 'transparent',
                            position: 'relative',
                          }}
                        >
                          {dayIndex === 0 && (
                            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}>
                              {houseBookings.map((b, idx) => {
                                const startUTC = new Date(b.start.toISOString().substring(0, 10) + 'T00:00:00Z');
                                const endUTC = new Date(b.end.toISOString().substring(0, 10) + 'T00:00:00Z');
                                const seasonUTC = new Date(startOfSeasonStr.substring(0, 10) + 'T00:00:00Z');

                                const offsetDays = Math.round((startUTC.getTime() - seasonUTC.getTime()) / (1000 * 60 * 60 * 24));
                                const duration = Math.max(1, Math.round((endUTC.getTime() - startUTC.getTime()) / (1000 * 60 * 60 * 24)));

                                const guestName = b.summary || 'Занято';
                                const subText = `${b.platform}` + (b.guestsCount ? ` • ${b.guestsCount}` : '');
                                const title = `${guestName} (${b.platform}) | ${format(b.start, 'dd.MM')} - ${format(b.end, 'dd.MM')}`;

                                return (
                                  <div
                                    key={b.id + idx}
                                    style={{
                                      position: 'absolute',
                                      top: 'var(--cal-booking-top)',
                                      left: `calc(${offsetDays} * var(--cal-cell-width) + (var(--cal-cell-width) / 2))`,
                                      width: `calc(${duration} * var(--cal-cell-width) - 4px)`,
                                      height: 'var(--cal-booking-height)',
                                      background: b.color,
                                      borderRadius: '8px',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'flex-start',
                                      justifyContent: 'center',
                                      cursor: 'pointer',
                                      boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                                      overflow: 'hidden',
                                      whiteSpace: 'nowrap',
                                      opacity: b.status === 'Блок' ? 0.3 : 1,
                                    }}
                                    title={title}
                                    onClick={() => setSelectedBooking(b)}
                                  >
                                    <div style={{ padding: '0 8px', minWidth: 0, width: '100%', overflow: 'hidden' }}>
                                      <div
                                        style={{
                                          color: '#fff',
                                          fontSize: 'var(--cal-booking-font)',
                                          fontWeight: 600,
                                          textShadow: '0 1px 2px rgba(0,0,0,0.6)',
                                          lineHeight: 1.15,
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                        }}
                                      >
                                        {guestName}
                                      </div>
                                      <div
                                        style={{
                                          color: 'rgba(255,255,255,0.95)',
                                          fontSize: 'var(--cal-booking-sub)',
                                          fontWeight: 500,
                                          textShadow: '0 1px 2px rgba(0,0,0,0.6)',
                                          lineHeight: 1.2,
                                          marginTop: '1px',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                        }}
                                      >
                                        {subText}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedBooking && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.68)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setSelectedBooking(null)}
        >
          <div
            style={{
              background: '#1e293b',
              border: '1px solid var(--border-color)',
              borderRadius: '16px',
              padding: '1.5rem',
              maxWidth: '400px',
              width: '100%',
              boxShadow: '0 14px 35px rgba(0,0,0,0.6)',
              position: 'relative',
            }}
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedBooking(null)}
              aria-label="Закрыть"
              style={{
                position: 'absolute',
                top: '0.75rem',
                right: '0.9rem',
                color: 'var(--text-secondary)',
                fontSize: '1.6rem',
                lineHeight: 1,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '0.25rem',
              }}
            >
              ×
            </button>
            <div style={{ marginBottom: '1rem' }}>
              <span
                style={{
                  padding: '0.25rem 0.75rem',
                  borderRadius: '1rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  backgroundColor: `${selectedBooking.color}25`,
                  color: selectedBooking.color,
                }}
              >
                {selectedBooking.platform}
              </span>
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: '#fff', marginBottom: '0.35rem', wordBreak: 'break-word' }}>
              {selectedBooking.summary || 'Занято'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem', fontSize: '0.9rem' }}>
              Домик: <strong style={{ color: '#fff' }}>{selectedBooking.houseName}</strong>
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', backgroundColor: 'rgba(0,0,0,0.25)', padding: '1rem', borderRadius: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Заезд:</span>
                <span style={{ color: '#fff', fontWeight: 600 }}>{format(new Date(selectedBooking.start), 'dd.MM.yyyy')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Выезд:</span>
                <span style={{ color: '#fff', fontWeight: 600 }}>{format(new Date(selectedBooking.end), 'dd.MM.yyyy')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Ночей:</span>
                <span style={{ color: '#fff', fontWeight: 600 }}>
                  {Math.max(1, differenceInCalendarDays(new Date(selectedBooking.end), new Date(selectedBooking.start)))}
                </span>
              </div>
              {selectedBooking.guestsCount && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Гостей:</span>
                  <span style={{ color: '#fff', fontWeight: 600 }}>{selectedBooking.guestsCount}</span>
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedBooking(null)}
              style={{
                width: '100%',
                padding: '0.8rem',
                marginTop: '1.25rem',
                borderRadius: '10px',
                background: 'var(--accent-color)',
                color: '#fff',
                fontWeight: 600,
                fontSize: '0.95rem',
              }}
            >
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
