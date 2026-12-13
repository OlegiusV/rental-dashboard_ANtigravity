import { fetchMergedBookings } from '@/lib/bookingParser';
import { calculatePayout } from '@/config/pricing';
import { format, differenceInCalendarDays } from 'date-fns';

export const dynamic = 'force-dynamic';

export default async function ListPage() {
  const allBookings = await fetchMergedBookings();

  // Sort active first, canceled later, then by start date
  const sortedBookings = [...allBookings].sort((a, b) => {
    if (a.status === 'Отменена' && b.status !== 'Отменена') return 1;
    if (a.status !== 'Отменена' && b.status === 'Отменена') return -1;
    return a.start.getTime() - b.start.getTime();
  });

  const rows = sortedBookings.map(booking => {
    const isCanceled = booking.status === 'Отменена';
    const isBlock = booking.status === 'Блок';
    const nights = Math.max(1, differenceInCalendarDays(booking.end, booking.start));
    const { gross, net, commissionRate } = calculatePayout(booking.houseId, booking.platform, nights);
    return { booking, isCanceled, isBlock, nights, gross, net, commissionRate };
  });

  const totalNetIncome = rows.reduce(
    (sum, r) => (!r.isCanceled && !r.isBlock ? sum + r.net : sum),
    0
  );

  return (
    <div>
      <h1 style={{ fontSize: 'clamp(1.45rem, 5vw, 2rem)', fontWeight: 700, marginBottom: '1.5rem', color: '#fff' }}>
        Список бронирований и Доходы
      </h1>

      {/* Desktop Table */}
      <div className="glass-panel desktop-table-wrapper" style={{ overflow: 'hidden', marginBottom: '2rem' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '900px' }}>
            <thead style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
              <tr>
                <th style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontWeight: 500 }}>Домик / Гость</th>
                <th style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontWeight: 500 }}>Заезд — Выезд</th>
                <th style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontWeight: 500 }}>Ночей</th>
                <th style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontWeight: 500 }}>Платформа</th>
                <th style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontWeight: 500 }}>Статус</th>
                <th style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontWeight: 500, textAlign: 'right' }}>Выплата (Нетто)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ booking, isCanceled, isBlock, nights, gross, net, commissionRate }) => (
                <tr
                  key={booking.id}
                  style={{
                    borderBottom: '1px solid var(--glass-border)',
                    opacity: isCanceled || isBlock ? 0.4 : 1,
                    background: isCanceled || isBlock ? 'rgba(0,0,0,0.2)' : 'transparent',
                  }}
                >
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <div style={{ color: '#fff', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: booking.color }} />
                      {booking.houseName}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {booking.summary} {booking.guestsCount ? `(${booking.guestsCount})` : ''}
                    </div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    <span style={{ color: '#fff' }}>{format(booking.start, 'dd.MM')}</span>
                    <span style={{ color: 'var(--text-secondary)', margin: '0 0.5rem' }}>—</span>
                    <span style={{ color: '#fff' }}>{format(booking.end, 'dd.MM.yyyy')}</span>
                  </td>
                  <td style={{ padding: '1rem 1.5rem', color: '#fff', fontWeight: 600 }}>{nights}</td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <span
                      style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '1rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: `${booking.color}20`,
                        color: booking.color,
                      }}
                    >
                      {booking.platform}
                    </span>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.25rem', paddingLeft: '0.25rem' }}>
                      Ком: {Math.round(commissionRate * 100)}%
                    </div>
                  </td>
                  <td style={{ padding: '1rem 1.5rem' }}>
                    <span
                      style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '1rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: isCanceled
                          ? 'rgba(239, 68, 68, 0.1)'
                          : isBlock
                          ? 'rgba(100, 116, 139, 0.1)'
                          : 'rgba(16, 185, 129, 0.1)',
                        color: isCanceled ? 'var(--danger)' : isBlock ? '#94a3b8' : 'var(--success)',
                      }}
                    >
                      {booking.status}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                    <div style={{ color: isCanceled || isBlock ? 'var(--text-secondary)' : '#10b981', fontWeight: 700, fontSize: '1.1rem' }}>
                      {isBlock ? '—' : `NOK ${net.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', textDecoration: isCanceled ? 'line-through' : 'none' }}>
                      {isBlock ? '' : `Брутто: NOK ${gross.toLocaleString('ru-RU')}`}
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    Нет бронирований
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="mobile-cards-list" style={{ marginBottom: '1.5rem' }}>
        {rows.map(({ booking, isCanceled, isBlock, nights, gross, net }) => (
          <div
            key={booking.id}
            className="glass-panel"
            style={{
              padding: '1rem',
              opacity: isCanceled || isBlock ? 0.5 : 1,
              borderLeft: `4px solid ${booking.color}`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.4rem' }}>
              <div style={{ fontWeight: 700, color: '#fff', fontSize: '0.95rem' }}>{booking.houseName}</div>
              <span
                style={{
                  padding: '0.2rem 0.6rem',
                  borderRadius: '999px',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  backgroundColor: `${booking.color}25`,
                  color: booking.color,
                  whiteSpace: 'nowrap',
                }}
              >
                {booking.platform}
              </span>
            </div>

            <div style={{ color: 'var(--text-primary)', fontSize: '0.88rem', marginBottom: '0.65rem' }}>
              {booking.summary || 'Занято'}
              {booking.guestsCount ? <span style={{ color: 'var(--text-secondary)' }}> • {booking.guestsCount}</span> : null}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', color: 'var(--text-secondary)', paddingTop: '0.6rem', borderTop: '1px solid var(--glass-border)' }}>
              <div>
                <strong style={{ color: '#fff' }}>{format(booking.start, 'dd.MM')}</strong> —{' '}
                <strong style={{ color: '#fff' }}>{format(booking.end, 'dd.MM.yyyy')}</strong>{' '}
                <span>({nights} н.)</span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ color: isCanceled || isBlock ? 'var(--text-secondary)' : '#10b981', fontWeight: 700, fontSize: '0.95rem' }}>
                  {isBlock ? '—' : `NOK ${net.toLocaleString('ru-RU', { maximumFractionDigits: 0 })}`}
                </div>
                {!isBlock && (
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                    Брутто: {gross.toLocaleString('ru-RU')}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <div className="glass-panel" style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Нет бронирований
          </div>
        )}
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center', borderTop: '4px solid #10b981' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', color: 'var(--text-secondary)', fontWeight: 500, margin: 0 }}>Ожидаемый общий доход (Чистыми)</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.5rem' }}>Сумма по всем активным бронированиям с учетом комиссий платформ</p>
        </div>
        <div style={{ fontSize: 'clamp(1.75rem, 5vw, 3rem)', fontWeight: 800, color: '#fff' }}>
          NOK {totalNetIncome.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </div>
    </div>
  );
}
