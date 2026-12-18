import type { FikenExpenseSummary } from '@/lib/fikenExpenses';
import styles from './ExpenseCategories.module.css';

const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'NOK',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const date = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

export default function ExpenseCategories({ summary }: { summary: FikenExpenseSummary }) {
  return (
    <section className={styles.section} aria-labelledby="expense-categories-title">
      <div className={styles.headingRow}>
        <div>
          <span className={styles.eyebrow}>БУХГАЛТЕРИЯ · 2026</span>
          <h2 id="expense-categories-title">Расходы и возможные вычеты</h2>
          <p>
            Суммы считаются по активным проводкам Fiken. «Расход» показан без возвратного MVA,
            «оплачено» — вместе с MVA.
          </p>
        </div>
        <div className={summary.source === 'live' ? styles.liveBadge : styles.warningBadge}>
          <span className={styles.liveDot} />
          {summary.source === 'live' ? 'Fiken API подключён' : 'Fiken временно недоступен'}
        </div>
      </div>

      <div className={styles.summaryStrip}>
        <div>
          <span>Расходы в Fiken</span>
          <strong>{money.format(summary.totalNet)}</strong>
        </div>
        <div>
          <span>Фактически оплачено</span>
          <strong>{money.format(summary.totalGross)}</strong>
        </div>
        <div>
          <span>Пока вне {summary.categories.length} разделов</span>
          <strong>{money.format(summary.unclassifiedNet)}</strong>
          <small>{summary.unclassifiedEntries === 0 ? 'Все проводки распределены' : `${summary.unclassifiedEntries} записей требуют распределения`}</small>
        </div>
        <div>
          <span>Последняя проверка</span>
          <strong>{date.format(new Date(`${summary.asOf}T12:00:00`))}</strong>
        </div>
      </div>

      <div className={styles.grid}>
        {summary.categories.map((category, index) => {
          const hasEntries = category.entries > 0;
          const progress = category.limit
            ? Math.min(100, Math.round(((category.used ?? 0) / category.limit) * 100))
            : 0;

          return (
            <article className={styles.card} key={category.id}>
              <div className={styles.cardTop}>
                <span className={styles.emoji} aria-hidden>{category.emoji}</span>
                <span className={styles.index}>{String(index + 1).padStart(2, '0')}</span>
              </div>
              <h3>{category.title}</h3>
              <p className={styles.note}>{category.note}</p>

              <div className={styles.amountRow}>
                <div>
                  <span>Учтено как расход</span>
                  <strong>{money.format(category.net)}</strong>
                </div>
                <span className={hasEntries ? styles.ready : styles.empty}>
                  {hasEntries ? `${category.entries} запис.` : 'Нет записей'}
                </span>
              </div>

              {category.gross !== category.net && (
                <div className={styles.gross}>Оплачено с MVA: {money.format(category.gross)}</div>
              )}

              {category.limit && (
                <div className={styles.limitBlock}>
                  <div className={styles.limitLabels}>
                    <span>Использовано: {category.used} из {category.limit}</span>
                    <strong>{Math.max(0, category.limit - (category.used ?? 0))} осталось</strong>
                  </div>
                  <div className={styles.progress}>
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  {category.secondary && <small>{category.secondary}</small>}
                </div>
              )}

              {category.review && <div className={styles.review}>Нужна проверка права на вычет</div>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
