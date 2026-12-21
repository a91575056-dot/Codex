import { SwipeDisclosure } from "./swipe-disclosure";
import { CalendarDays } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Heading, DemoNotice } from "./finance-view";
import { GoalForm, ContributionForm, DeleteGoalRecord } from "./goal-forms";
import {
  goalProgress,
  todayISO,
  type Goal,
  type Contribution,
} from "@/lib/goals";
import { money as formatMoney } from "@/lib/finance";
export function GoalsView({
  goals,
  contributions,
  demo = false,
}: {
  goals: Goal[];
  contributions: Contribution[];
  demo?: boolean;
}) {
  const today = demo ? "2026-11-11" : todayISO();
  return (
    <>
      <Heading
        title="Obiective de economisire"
        description="Pune bani deoparte și urmărește cât mai ai până la obiectiv."
      />
      {demo && <DemoNotice />}
      <section
        className="ft-savings-tiles orbit-savings-deck"
        aria-label="Economii pe monede"
      >
        {(["MDL", "EUR"] as const).map((currency) => {
          const total = goals
            .filter((g) => g.currency === currency)
            .reduce(
              (sum, g) =>
                sum + BigInt(goalProgress(g, contributions, today).saved),
              BigInt(0),
            );
          if (total > BigInt(Number.MAX_SAFE_INTEGER))
            throw Error("Economiile depășesc limita de precizie.");
          return (
            <div key={currency} className="ft-savings-tile">
              <span className="ft-tile-unit">{currency}</span>
              <span className="ft-tile-label">
                Economii dedicate {currency}
              </span>
              <strong>{formatMoney(Number(total) / 100, currency)}</strong>
            </div>
          );
        })}
      </section>
      <p className="lab-help mb-4">
        Contribuțiile sunt evidențiate separat și nu se scad din sold.
      </p>
      {!demo && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Un obiectiv nou</CardTitle>
          </CardHeader>
          <CardContent>
            <GoalForm />
          </CardContent>
        </Card>
      )}
      {!goals.length && (
        <p className="empty-state" role="status">
          Nu ai obiective încă. Creează primul obiectiv și înregistrează
          economiile deja dedicate lui.
        </p>
      )}
      <div className="goal-grid">
        {goals.map((goal) => {
          const money = (amount: number) => formatMoney(amount, goal.currency);
          const progress = goalProgress(goal, contributions, today);
          const entries = contributions.filter((c) => c.goal_id === goal.id);
          return (
            <Card
              key={goal.id}
              data-goal-id={goal.id}
              data-swipe-disclosure={!demo ? "" : undefined}
              className="ft-goal-card orbit-goal-pocket"
            >
              <CardHeader className="section-heading">
                <CardTitle>{goal.name}</CardTitle>
                <span className="category">
                  {progress.remaining === 0
                    ? "Atins"
                    : progress.overdue
                      ? "Termen depășit"
                      : "În progres"}
                </span>
              </CardHeader>
              <CardContent>
                <div className="goal-value">
                  <strong>{money(progress.saved / 100)}</strong>
                  <span>din {money(goal.target_minor / 100)}</span>
                </div>
                <div
                  className="budget-track"
                  role="progressbar"
                  aria-label={`Progres ${goal.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress.percent}
                >
                  <div
                    style={{
                      width: `${progress.percent}%`,
                      background: "var(--chart-1)",
                    }}
                  />
                </div>
                <div className="goal-meta">
                  <span>{progress.percent}% realizat</span>
                  <span>
                    <CalendarDays size={13} /> {goal.due_on}
                  </span>
                </div>
                <p className="lab-help">
                  Rămas: {money(progress.remaining / 100)}.{" "}
                  {progress.requiredMonthly === null
                    ? "Termenul a trecut; poți stabili un termen nou."
                    : progress.remaining === 0
                      ? "Obiectivul este acoperit."
                      : `Necesar orientativ: ${money(progress.requiredMonthly / 100)} / lună, inclusiv luna curentă.`}
                </p>
                {!demo && (
                  <>
                    <SwipeDisclosure label="Adaugă o contribuție">
                      <ContributionForm
                        goalId={goal.id}
                        currency={goal.currency}
                      />
                    </SwipeDisclosure>
                    <details className="goal-detail">
                      <summary>Editează obiectivul</summary>
                      <GoalForm goal={goal} />
                    </details>
                  </>
                )}
                <details className="goal-detail">
                  <summary>Contribuții înregistrate ({entries.length})</summary>
                  {!entries.length && (
                    <p className="lab-help">Nicio contribuție înregistrată.</p>
                  )}
                  {entries.map((c) => (
                    <div className="goal-record" key={c.id}>
                      <strong>{money(c.amount_minor / 100)}</strong>
                      <span>
                        {c.occurred_on}
                        {c.note ? ` · ${c.note}` : ""}
                      </span>
                      {!demo && (
                        <DeleteGoalRecord id={c.id} type="contribution" />
                      )}
                    </div>
                  ))}
                </details>
                {!demo && <DeleteGoalRecord id={goal.id} type="goal" />}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
