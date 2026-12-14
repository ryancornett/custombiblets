import type { Plan } from '../domain/Plan';
import { SelectedDates } from '../domain/SelectedDates';
import { schedule } from '../domain/Passages';

export class ReadingFactory {
    async GenerateReadings(plan: Plan) {
        const Dates = new SelectedDates(plan).getDates();
        const Readings = schedule(plan, Dates.length).map((ToReadToday, i) => ({
            Day: i + 1, ToReadToday
        }));
        return { Readings, Dates };
    }
}
