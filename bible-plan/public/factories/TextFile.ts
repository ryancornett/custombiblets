import { Plan } from "../domain/Plan";
import { Reading } from "../domain/Reading";
import { ReadingFactory } from "./ReadingFactory";


export class TextFile {
    public async generateCalendar(plan: Plan): Promise<{}> {
        let factory = new ReadingFactory();
        const result = await factory.GenerateReadings(plan);
        let obj: Record<string, string> = {
            name: `${plan.Name}`
        };
        for (let i : number = 0; i < result.Dates!.length; i++) {
            const date = result.Dates[i];
            obj[date] = `${result.Readings![i].ToReadToday}`;
        }
        return obj;
    }
}
