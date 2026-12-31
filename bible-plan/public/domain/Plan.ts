import { Options } from "./Options.ts";

export class Plan {
    Name = "Your Plan Name";
    Books: string[] = [];
    SplitLongChapters = false;
    StartDate: Date;
    EndDate: Date;
    ReadingTime = "6:00 AM";
    ReadingDays = [...Options.Days];

    constructor(today = new Date()) {
        this.StartDate = new Date(today);
        this.StartDate.setHours(0, 0, 0, 0);
        this.EndDate = new Date(this.StartDate);
        this.EndDate.setDate(this.EndDate.getDate() + 14);
    }
}
