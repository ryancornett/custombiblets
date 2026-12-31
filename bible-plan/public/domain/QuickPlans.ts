import { Books } from "./Books.ts";
import { Plan } from "./Plan.ts";

const bible = [...Books.OldTestament, ...Books.NewTestament];

// Use the regular scheduler for original, canonical-order reading plans.
export function quickPlans(today: Date) {
    const year = today.getFullYear();
    return [
        { name: "Bible in 365 days", books: bible, days: 365 },
        { name: "New Testament in 90 days", books: Books.NewTestament, days: 90 },
        { name: "Gospels in 30 days", books: Books.NewTestament.slice(0, 4), days: 30 },
        { name: "Psalms in 30 days", books: ["Psalms"], days: 30 },
        { name: `Finish in ${year}`, books: bible, days: null }
    ];
}

export function createQuickPlan(choice: ReturnType<typeof quickPlans>[number], today: Date, time: string) {
    const plan = new Plan(today);
    plan.Name = choice.name;
    plan.Books = [...choice.books];
    plan.ReadingTime = time;
    plan.EndDate = new Date(plan.StartDate);
    if (choice.days === null) plan.EndDate.setMonth(11, 31);
    else plan.EndDate.setDate(plan.StartDate.getDate() + choice.days - 1);
    return plan;
}
