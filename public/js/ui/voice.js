// The Proctor: the facility's announcer. Deadpan, faintly passive-aggressive, secretly rooting for you.
// Lines rotate without repeating until a pool runs out.

const POOLS = {
  right: [
    'Correct. The Proctor is contractually required to say "good job." Good job.',
    'Correct. Statistically, that was bound to happen eventually.',
    'Correct. Your confidence rating has been upgraded from "concerning" to "cautious."',
    'Right. Please do not let this go to your head. Your head is needed for the next question.',
    'Correct. A small, emotionally neutral bell would ring here if the budget allowed.',
    'Right. The facility had money on the other answer. The facility is not upset.',
    'Correct. This result has been filed under "unexpected successes." It is a thin folder. It is getting thicker.',
    'Right. Your answer has been verified by a team of independent mathematicians. Just one, actually. It was the Proctor.',
    'Correct. Somewhere, a professor felt a brief, unexplained sense of pride.',
    'Right. Please continue testing. Testing is what you do now.',
    'Correct. The Proctor notes that you did not even hesitate. Suspicious.',
    'Right. If this keeps up, the facility will have to write harder questions. Thank you for that.',
  ],
  wrong: [
    'Incorrect. Do not worry. The test will be repeated until morale improves.',
    'Not quite. Interesting. Wrong, but interesting.',
    'Incorrect. This has been logged under "learning experiences," which is the facility\'s largest file.',
    'No. But you were confident, and confidence is almost the same as being right. It is not.',
    'Incorrect. Please remain calm. Remaining calm is not on the exam, but it is encouraged.',
    'Wrong. That is fine. That is what practice is for. The Proctor is saying that sincerely, which is rare.',
    'Incorrect. A fresh specimen of this question will be released into the chamber shortly.',
    'Not quite. The good news: you found one of the wrong answers. There were several to choose from.',
    'Incorrect. The Proctor has seen worse. The Proctor would prefer not to discuss what.',
    'No. Read the explanation below. The Proctor wrote it personally, in the dark, for you.',
  ],
  gaveUp: [
    'Assistance granted. Asking for help is a sign of strength. The Proctor has written down "sign of something."',
    'Here is the answer. Nobody will know. Except the progress tracker. And the Proctor. And now you.',
    'Solution released. Study it carefully. It will return wearing different numbers.',
    'Answer revealed. The facility respects a test subject who knows when to read the manual.',
  ],
  streak5: [
    'Five in a row. The Proctor is beginning to suspect you studied.',
    'Five consecutive correct answers. The facility is recalibrating its expectations upward. Grudgingly.',
  ],
  streak10: [
    'Ten in a row. This is going on your permanent record. In a good way, apparently.',
    'Ten straight. The Proctor has run out of sarcastic remarks and is improvising. Well done.',
  ],
  mastered: [
    'Chamber complete. You have demonstrated competence, which the facility will now reward with different material.',
    'Chamber complete. Your performance has been noted, laminated, and placed in a drawer the Proctor opens on bad days.',
    'Chamber complete. The facility is legally prohibited from offering a prize. Please accept this paragraph instead.',
  ],
};

const used = {};
export function line(kind) {
  const pool = POOLS[kind];
  if (!pool) return '';
  used[kind] ||= [];
  if (used[kind].length >= pool.length) used[kind] = [];
  let i;
  do { i = Math.floor(Math.random() * pool.length); } while (used[kind].includes(i));
  used[kind].push(i);
  return pool[i];
}

/** One line per test chamber, shown under its title. */
export const CHAMBER = {
  notation: 'In this chamber you will write long sums as short sums. Efficiency is the highest form of laziness.',
  induction: 'If you can do one step, and every step lets you do the next, you can do infinitely many. The facility finds this deeply unsettling.',
  sums: 'Gauss did this as a child. No pressure.',
  recursion: 'Each term depends entirely on the one before it, much like your grade.',
  linear: 'Two previous terms, one characteristic equation, zero guessing. Guessing is reserved for the multiple choice.',
  setbuilder: 'Every integer in this chamber belongs to a set. Some belong to two. Please do not judge them.',
  venn: 'Shade only the requested regions. Unrequested shading will be reported to the authorities, who are also the Proctor.',
  powerset: 'The set of all subsets of all subsets. The facility apologizes for the recursion.',
  setproofs: 'Some statements are true for all sets. Others only claim to be. Find out which, and then feel smug about it.',
  functions: 'Every element of X gets exactly one arrow. That is more fairness than the facility usually provides.',
  infinite: 'Infinite sets, finite patience. Proceed.',
  countability: 'Some infinities are bigger than others. The facility has filed this under "not our problem."',
  relations: 'Reflexive, symmetric, transitive. Three properties. Most relations manage one.',
  equivalence: 'Strings are grouped by what they have in common, which is more than most test subjects manage.',
  // Final exam chambers
  logic: 'Every statement here is either true or false. The facility wishes the same could be said of its test subjects.',
  boolean: 'Build a circuit from a truth table. If it catches fire, that was not one of the rows.',
  quantifiers: 'For all test subjects, there exists a question they get wrong. Prove the Proctor wrong.',
  arguments: 'An argument can sound convincing and still be invalid. The Proctor has heard many of them, mostly about deadlines.',
  divisibility: 'a divides b means b = ak for some integer k. Everything else in this chamber is just paperwork.',
  divmod: 'Division with a remainder. The remainder must be between 0 and d − 1. The facility is very strict about this.',
  rational: 'Some numbers can be written as fractions. Others refuse. Respect their boundaries.',
  sequences: 'Find the pattern, write the formula, add it all up. The sequence does not care how you feel about it.',
  intervals: 'Square brackets include the endpoint. Round ones do not. Entire grades have been lost over this.',
  multiples: 'How many multiples of six live in the three digits? The facility counted. You will too.',
  multiplication: 'Four letters, three digits, an alarming number of license plates. Multiply responsibly.',
  inclusion: 'Students chose courses. Some chose several. Some chose none, which the Proctor respects.',
  probability: 'An urn is chosen at random. A ball is drawn. You are asked where it came from. This is called Bayes, not detective work.',
};

export const TEXT = {
  loading: 'Calibrating the question generator. Please stand by.',
  retryTag: 'Returning subject: a question type you missed',
  reviewTag: (title) => `Recall test · ${title}`,
  giveUp: 'Request assistance',
  next: 'Next test',
  check: 'Submit',
  proceed: (title) => `Proceed to ${title}`,
  orderEmpty: 'Click the steps in order. The facility recommends starting at the beginning.',
  orderNudge: 'Every step goes somewhere. That is the rule.',
  unreadable: 'The Proctor could not read that. Digits, please. A minus sign is permitted.',
  multiHint: 'Select every answer that applies, then submit. The Proctor will be checking all of them.',
  vennHint: 'Click a region to shade it. Click again to unshade it. The facility believes in second chances, within reason.',
  allDone: {
    title: 'All fourteen chambers complete.',
    body: 'There is no reward. The reward was the discrete mathematics you learned along the way. The Proctor recommends sleep, water, and a pencil with an eraser.',
  },
};
