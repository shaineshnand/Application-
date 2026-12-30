export const partner = process.env.NEXT_PUBLIC_PARTNER_NAME || "My love";
export const portrait = process.env.NEXT_PUBLIC_PORTRAIT || "/portrait.svg";
export const cv = [
  [
    "Professional profile",
    "Shainesh Nand. A romantic with a practical streak. I believe in saying “I love you” out loud and remembering how you like your tea.",
  ],
  [
    "Career objective",
    "To build a life with you where we both feel safe enough to be silly, honest enough to grow and free to pursue our own dreams.",
  ],
  [
    "Personal qualities",
    "Loyalty in the choices I make. Patience when things get complicated. Honesty even when it takes courage. And a sense of humour, especially about myself.",
  ],
  [
    "Experience",
    "The everyday work I’m ready for includes planning dates, sharing chores and listening without immediately trying to fix everything.",
  ],
  [
    "Achievements",
    "My definition of success is simple. You feel heard after a difficult conversation, and we both still look forward to coming home.",
  ],
];
// Add real anecdotes here, or leave empty to hide them.
export const stories: string[] = []; // ["A moment we shared …", "Something we accomplished together …"]
export const skills = [
  "Loyalty",
  "Patience",
  "Communication",
  "Affection",
  "Honesty",
  "Humour",
  "Emotional support",
  "Commitment",
];
export const qualifications = [
  "Certified Hug Provider",
  "Professional Hand Holder",
  "Future Adventure Partner",
];
export const letter = [
  "I could have put “I love you” at the top of a blank page and called it an application. But I wanted to tell you what I mean when I say it.",
  "I want the ordinary days with you. I want to hear the long version of how your day went, get distracted together in the grocery aisle and make plans for a Sunday that we might happily spend doing nothing.",
  "I know there will be harder days too. I won’t always get it right. When I get it wrong, I want to listen, own my part and do better. I want you to have room to change your mind, chase something new and be entirely yourself with me.",
  "That’s why I’m applying to be your forever person. I want to keep learning who you are, even years from now. And if you’d like to discuss my qualifications over dinner, I’d be very happy to arrange the interview.",
];
export const choices = {
  approved: "APPROVE APPLICATION ❤️",
  interview: "REQUEST AN INTERVIEW 💌",
  time: "I NEED MORE TIME",
};
export type Decision = keyof typeof choices;
export const results = {
  approved: [
    "APPLICATION APPROVED! ❤️",
    "Shainesh, you've officially been offered the position of her forever person.",
  ],
  interview: [
    "You’re invited to an interview 💌",
    "Dinner, coffee or a walk together? Tell Shainesh when you’re free. He’ll bring his best answers and probably a few butterflies.",
  ],
  time: [
    "Take all the time you need",
    "There’s no deadline, my love. Whenever you’re ready, we can talk about it together.",
  ],
};
