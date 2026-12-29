// The plan itself: meetings, timed agendas and wording. Edit this file to change the content.
import { MGR_QGROUPS, TEAM_QGROUPS } from "./prep-data.js?v=18";
const s = (m, t, p, extra) => ({ m, t, p, ...extra });

// Questions from the prep pack, by group and number.
const pick = groups => (id, ...n) => { const g = groups.find(x => x.id === id).qs; return n.length ? n.map(i => g[i - 1]) : g; };
const mq = pick(MGR_QGROUPS), tq = pick(TEAM_QGROUPS);
export const LIBRARY = { manager: MGR_QGROUPS, person: TEAM_QGROUPS };
export const PREREAD = TEAM_QGROUPS[0].qs;

export const TRACKS = {
  manager: { name: "Your manager", short: "Manager", purpose: "Direction, decisions and support" },
  person: { name: "Direct reports", short: "Reports", purpose: "Trust, obstacles and growth" },
  team: { name: "The whole team", short: "Team", purpose: "Shared priorities and decisions" }
};

export const PHASES = [
  { from: 1, to: 7, name: "Week 1", aim: "Listen and get clear on expectations", manager: "Define success and what you can decide alone.", person: "Hold a first 1:1 with everyone.", team: "Introduce yourself. Announce no changes." },
  { from: 8, to: 30, name: "To day 30", aim: "Understand the work and the people", manager: "Test your understanding and share early findings.", person: "Learn each person's work, strengths and obstacles. Keep one promise to each.", team: "Start the weekly rhythm, then share what you heard." },
  { from: 31, to: 60, name: "To day 60", aim: "Fix one or two things people asked for", manager: "Report on quick wins and ask for decisions.", person: "Give regular feedback and begin growth talks.", team: "Solve one or two shared problems together." },
  { from: 61, to: 90, name: "To day 90", aim: "Set the direction", manager: "Agree goals and ask for feedback on you.", person: "Agree two or three personal goals.", team: "Agree three to five team goals." }
];

const M = {
  "manager-1": { track: "manager", day: 1, name: "Expectations", goal: "Know what success looks like, what matters first and what you can decide alone. Pick the questions that matter most.", segs: [
    s(10, "Working styles", mq("together", 4, 5, 6, 7)),
    s(15, "The role and what success looks like", [...mq("success", 1, 2, 4, 5), ...mq("biz")]),
    s(10, "The team you inherit", [...mq("team"), ...mq("context")], { tip: "Treat opinions about individuals as input. Form your own view from their work." }),
    s(10, "First priorities and quick wins", ["What is urgent now, and what can wait?", ...mq("success", 3, 6), ...mq("rhythm")]),
    s(10, "How we work together", mq("together", 1, 2, 3, 8)),
    s(5, "Support and next steps", [...mq("people"), ...mq("dev")])] },
  "manager-2": { track: "manager", day: 4, name: "The team and its history", goal: "Learn what happened before you arrived.", segs: [
    s(10, "Reputation", ["What does this team do well?", "Where has it disappointed people?"]),
    s(15, "History", ["What happened with the previous manager?", "What has been tried before, and why did it not last?"]),
    s(15, "People", ["Did anyone on the team apply for this role?", "Are there promises about pay, promotion or workload that I should know about?"], { tip: "Treat opinions about individuals as input. Form your own view from their work." }),
    s(5, "Close", ["Agree what you will look into first."])] },
  "manager-3": { track: "manager", day: 11, name: "Relationships", goal: "Know who depends on you and how decisions are made.", segs: [
    s(15, "Who depends on us", ["Which departments or leaders depend on us most?", "Who should I build a relationship with first?"]),
    s(15, "How decisions happen", ["How are difficult decisions really made here?", "Which topics need care?"]),
    s(10, "Early impressions", ["Share two things you have noticed.", "Does that match what you see?"]),
    s(5, "Close", ["Ask for one or two introductions."])] },
  "manager-4": { track: "manager", day: 27, name: "30-day review", goal: "Agree your findings and quick wins before you share them with the team.", segs: [
    s(10, "What I heard", ["Present three or four themes, without naming who said what."]),
    s(10, "What it means", ["Name the main strength.", "Name the main risk."]),
    s(10, "What I propose", ["Suggest one or two quick wins for the next 30 days."]),
    s(10, "What I need", ["Ask for the decisions, budget or support you need."]),
    s(5, "Feedback on me", ["What am I missing?", "What should I do differently?"])] },
  "manager-5": { track: "manager", day: 82, name: "Goals and feedback", goal: "Agree the direction before the team session.", segs: [
    s(10, "Results so far", ["Show what the quick wins changed."]),
    s(15, "Goals", ["Present three to five draft team goals and the reason for each.", "Which would you change?"]),
    s(10, "Resources", ["What do these goals need?", "What should we stop doing?"]),
    s(10, "Feedback on me", ["What should I do more of or less of?", "What do you expect from me in the next six months?"])] },
  "manager-w": { track: "manager", name: "Weekly check-in", goal: "Leave with priorities confirmed and decisions made.", segs: [
    s(5, "Results", ["Progress against the top priorities."]),
    s(10, "Decisions needed", ["Options, your recommendation and the deadline."]),
    s(5, "Risks", ["What could go wrong, and what you are doing about it."]),
    s(5, "People", ["Hiring, performance, workload and recognition."]),
    s(5, "Feedback", ["What should I do more of or less of?"])] },

  "person-1": { track: "person", day: 2, name: "Getting to know each other", goal: "Listen. Pick eight to ten questions, and leave with one promise you can keep quickly.", segs: [
    s(5, "Welcome", ["I'm here to listen. I'll take notes so that I remember what you tell me."], { tip: "Be honest about confidentiality: you will keep this private unless it concerns safety, misconduct or something you must report." }),
    s(10, "Getting to know them", [...tq("know"), ...tq("pre", 1, 4)]),
    s(10, "Their role and current work", [...tq("pre", 2), ...tq("work")]),
    s(10, "The team and ways of working", [...tq("pre", 3, 5), ...tq("team"), ...tq("together", 1)]),
    s(5, "Growth", tq("growth")),
    s(5, "Working rhythm and next steps", [...tq("together", 2, 3, 4), "What would you like to know about me?", "Here is what I heard, and here is what I will do."])] },
  "person-2": { track: "person", day: 10, name: "Their current work", goal: "See the work up close and remove one obstacle.", segs: [
    s(5, "What I promised", ["Report back on every promise from last time."]),
    s(15, "The work", ["Show me what you are working on now.", "Which part is harder than it should be?"]),
    s(5, "One obstacle", ["What is one thing I could remove for you this week?"]),
    s(5, "Close", ["Agree who does what, by when."])] },
  "person-3": { track: "person", day: 29, name: "What good looks like", goal: "Agree expectations and which decisions are theirs.", segs: [
    s(5, "Their topics", ["What is most important for us to discuss today?"]),
    s(15, "Expectations", ["What does good work look like in your role?", "Here is what I would add."]),
    s(10, "Decisions", ["Which decisions can you make alone?", "Which do you want to talk through first?"]),
    s(10, "Strengths", ["Name one strength you have seen, with an example.", "What would let you use it more?"]),
    s(5, "Close", ["Agree who does what, by when."])] },
  "person-4": { track: "person", day: 50, name: "Growth", goal: "Choose one skill to build and one way to practice it.", segs: [
    s(10, "Looking back", ["When did you last enjoy your work here?", "What drains your energy?"]),
    s(15, "Looking ahead", ["Which skill do you want to build?", "What work would stretch you?"]),
    s(5, "Next step", ["Agree one task that practices the skill."])], },
  "person-5": { track: "person", day: 80, name: "Personal goals", goal: "Agree two or three goals linked to the team's.", segs: [
    s(10, "Results", ["What are you proud of since we started?", "What would you do differently?"]),
    s(20, "Goals", ["Draft two or three goals together.", "How does each one help the team?", "How will we know it is done?"]),
    s(10, "Support", ["What do you need from me to reach them?"]),
    s(5, "Feedback on me", ["What should I start, stop or continue?"])] },
  "person-w": { track: "person", name: "Regular 1:1", goal: "Their meeting, their topics first.", segs: [
    s(10, "Their topics", ["What is most important for us to discuss today?"], { bank: true }),
    s(10, "Priorities and obstacles", ["Where are you stuck?", "What do you need from me?"]),
    s(5, "Feedback both ways", ["Give one specific point.", "What could I do better?"]),
    s(5, "Actions", ["Agree who does what, by when."])] },

  "team-1": { track: "team", day: 1, name: "First team meeting", goal: "Be human, be clear, promise nothing you can't keep.", segs: [
    s(5, "Who you are", ["Your background, and one personal detail."]),
    s(5, "How you work", ["Two or three values, such as honesty, clear priorities and no surprises."]),
    s(5, "What happens next", ["1:1s with everyone, then a summary at about day 30."]),
    s(10, "Questions", ["Answer what you can. Write down the rest."], { tip: "Don't criticize the previous manager, compare the team with your old one, or promise changes." }),
    s(5, "Close", ["Current priorities stay the same.", "Say how to reach you if something is urgent."])] },
  "team-2": { track: "team", day: 30, name: "What I heard", goal: "Show you listened, and choose what to fix first.", segs: [
    s(10, "The themes", ["Thank the team. Present three or four themes.", "Never reveal who said what."]),
    s(15, "Check them", ["What is missing?", "What is wrong?"]),
    s(20, "Choose", ["Which one or two problems should we fix first?"]),
    s(10, "Plan", ["Agree owners, dates and how you will know it worked."]),
    s(5, "What stays", ["Say what will not change now, and why."])] },
  "team-3": { track: "team", day: 88, name: "Direction", goal: "Leave with goals the team helped shape.", segs: [
    s(15, "Quick wins", ["Review what changed and what you learned."]),
    s(20, "Draft goals", ["Present three to five goals and the reason for each."]),
    s(30, "Discuss", ["What are the risks?", "Is the workload realistic?", "What do we stop doing?"]),
    s(15, "Owners", ["Agree owners and first steps."]),
    s(10, "Working together", ["How do we want to work together from here?"])] },
  "team-w": { track: "team", name: "Weekly team meeting", goal: "Solve what needs several people. Send the rest in writing.", segs: [
    s(5, "Wins and thanks", ["Who helped us move forward this week?"]),
    s(10, "Priorities", ["Are our top three on track?"]),
    s(20, "One or two problems", ["What are the options?", "What do we decide?"], { tip: "Ask quieter people first, and give your own opinion last." }),
    s(5, "Company news", ["What does the team need to know?"]),
    s(5, "Actions", ["Who does what, by when?"])] }
};
for (const [id, t] of Object.entries(M)) { t.id = id; t.total = t.segs.reduce((a, x) => a + x.m, 0); }
export const MEETINGS = M;
export const milestones = track => Object.values(M).filter(t => t.track === track && t.day).sort((a, b) => a.day - b.day);

export const BANK = [
  "What could we stop doing?", "Which task takes longer than it should?", "When did you last enjoy your work here?",
  "What drains your energy?", "Who on the team helps you most?", "Where do we lose time between people?",
  "Which skill do you want to build?", "What work would stretch you?", "What should I start, stop or continue?", "What am I not seeing?"
];

export const SITUATIONS = {
  none: ["Nothing particular", "Keep listening. Two or three meetings will tell you more than a first impression."],
  strong: ["Strong performer", "Ask what keeps them here. Give them ownership, not just more work."],
  junior: ["New or junior", "Meet weekly, give clear steps and check understanding early."],
  expert: ["More expert than you", "Ask for advice. Agree on outcomes and leave the method to them."],
  passed: ["Wanted your job", "Acknowledge it once, privately. Offer real responsibility, but promise no promotion."],
  quiet: ["Quiet", "Send questions in advance and allow silence."],
  negative: ["Often negative", "Ask for one example and one solution. Act on what is fair."],
  under: ["Needs to improve", "Address it early with facts, support and a review date."]
};

export const CHECKLIST = {
  before: ["Confirm your title, reporting line and terms in writing", "Read up on the company, its customers and recent news", "Ask your manager for an org chart and current goals", "Practice a 60-second introduction", "Finish your old job well, and take no confidential files", "Rest for a few days"],
  week1: ["Book the first 60 minutes with your manager", "Book a first 1:1 with every direct report", "Send the 1:1 invitation", "Hold the first team meeting", "Set up the recurring meetings", "Send your manager a written summary of agreed expectations", "Review your promises before the week ends"]
};

export const WORDING = [
  { g: "First days", items: [
    ["Inviting someone to a first 1:1", "Hi [name], I'd like to get to know you and your work. There is nothing to prepare. I'll ask what is going well, what slows you down and what you need from me. Bring any questions you have for me too."],
    ["Opening your first team meeting", "I'm glad to be here. You know this work better than I do, so I'll spend my first weeks listening. I'll meet each of you individually, then share what I learned and what we'll do about it. For now, current priorities stay the same."],
    ["You don't know the answer", "I don't know yet. I'll get back to you by Thursday."]] },
  { g: "With your manager", items: [
    ["Asking for a decision", "We have two options. I recommend A because it is faster, although it costs more. Can we decide by Thursday?"],
    ["Giving bad news", "The delivery will be a week late. The cause is X. I have already done Y. I need Z from you."],
    ["Too many priorities", "I can finish A and B this month. If C comes first, B moves to next month. Which do you prefer?"],
    ["Disagreeing", "I see one risk in this plan. May I explain it before we decide?"],
    ["Weekly written update", "Progress:\nRisks:\nDecisions needed, and by when:\nPeople:\nNext week's top three:"]] },
  { g: "Feedback", items: [
    ["Praise", "In yesterday's client call, you summarized the problem clearly. It saved us a second meeting. Thank you."],
    ["Correction", "The last two reports arrived a day late, so finance could not close on time. What happened?"],
    ["Agreeing on improvement", "What will you change, and how can I help? Let's review it in two weeks."]] },
  { g: "Difficult questions", items: [
    ["“Will I get a raise?”", "I don't know yet, and I won't promise what I can't confirm. I'll learn how the process works and come back to you by [date]."],
    ["“Will you change the team?”", "I have no plan to share now. I'm learning first. If something affects you, I'll tell you as early and as openly as I can."],
    ["“X is not doing their job.”", "What have you seen, and how does it affect your work? Have you spoken with them?"],
    ["Someone wanted your job", "I understand this may be disappointing. I value your experience. What would you like to grow into?"]] },
  { g: "When a meeting goes wrong", items: [
    ["Nobody speaks", "Take two minutes to write down one idea, then we'll go around."],
    ["One person dominates", "Thank you, that's clear. I'd like to hear from the others."],
    ["Two people argue", "You agree on the goal but not the method. Let's compare the two options."],
    ["Someone challenges you", "That's a fair question. Here is my reason. What would you suggest?"],
    ["No decision", "I'll decide by tomorrow using what I heard, and explain why."]] }
];
