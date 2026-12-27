/** The path of one change, in order. */
export const shipSteps = [
  "A person approves the task",
  "An agent builds it in its own copy of the code",
  "Seven checks try to break it",
  "A fresh agent reviews it and proves what it finds",
  "A person sees it in pictures and approves it",
];

export interface Layer {
  name: string;
  detail: string;
}

/** Station 3, layer by layer. */
export const checks: Layer[] = [
  { name: "Format and lint", detail: "Catches messy code" },
  { name: "Types", detail: "Catches data in the wrong shape" },
  { name: "Unit tests", detail: "Catches broken rules" },
  { name: "Real database tests", detail: "Catches broken queries and migrations" },
  { name: "Production build", detail: "Catches an app that would not start" },
  { name: "Browser tests", detail: "Clicks through the app like a user" },
  { name: "AI evals", detail: "Catches worse answers when AI code changes" },
];

/** Station 4, question by question. */
export const questions: Layer[] = [
  { name: "Does it do what the task asked?", detail: "All of it, and nothing extra" },
  { name: "Can anyone see data that is not theirs?", detail: "Every access rule is checked" },
  { name: "What could it break elsewhere?", detail: "Code far away from the change counts too" },
  { name: "What if two people click at once?", detail: "A model checker tries every order of events" },
  { name: "Would a test fail if this broke?", detail: "If not, a test is missing" },
  { name: "Is there a simpler way?", detail: "Simple code is easier to trust" },
  { name: "Where is the proof?", detail: "A command that ran, or a path traced line by line" },
];

/** Station 5: a made-up change in a made-up app, in the shape of a real pull request. */
export const examplePullRequest = {
  title: "Show a new booking without a reload",
  problem: "You booked a room, but the page still said “No bookings” until you reloaded it.",
  solution: "Now the list updates the moment the booking is saved.",
  before: "Right after booking, the page says there are none.",
  after: "The same moment, the booking is there.",
};
