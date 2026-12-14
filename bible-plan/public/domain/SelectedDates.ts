import type { Plan } from './Plan';

export class SelectedDates {
    constructor(private plan: Plan) {}

    getDates(): string[] {
        const dates: string[] = [];
        const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
        const label = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const date = new Date(this.plan.StartDate);
        while (date <= this.plan.EndDate) {
            if (this.plan.ReadingDays.includes(weekday.format(date))) dates.push(label.format(date));
            date.setDate(date.getDate() + 1);
        }
        return dates;
    }
}
