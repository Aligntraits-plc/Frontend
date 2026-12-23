// Part 2 of the career survey. Reworded for SS2 and SS3 students on 23 December 2026. The server scores
// answers by the exact question and answer text, so change both together (careerPathService, REWORDED).
export const questions = [
  {
    id: "q1",
    question: "When you learn something new, what do you prefer?",
    options: [
      {
        label: "optionA",
        value: "Practical, hands-on experience"
      },
      {
        label: "optionB",
        value: "Exploring theories and possibilities"
      }
    ]
  },
  {
    id: "q2",
    question: "When you work on a group project, what do you do?",
    options: [
      {
        label: "optionA",
        value: "Prefer structured plans and clear goals"
      },
      {
        label: "optionB",
        value: "Adapt as you go and keep things flexible"
      }
    ]
  },
  {
    id: "q3",
    question: "When you make a decision, what do you do?",
    options: [
      {
        label: "optionA",
        value: "Focus on facts and logic"
      },
      {
        label: "optionB",
        value: "Consider how it affects people emotionally"
      },
    ]
  },
  {
    id: "q4",
    question: "What gives you energy?",
    options: [
      {
        label: "optionA",
        value: "Socializing and working with groups"
      },
      {
        label: "optionB",
        value: "Working alone or in quiet environments"
      },
    ]
  },
  {
    id: "q5",
    question: "When a group task gets difficult, what do you do?",
    options: [
      {
        label: "optionA",
        value: "Take control and solve problems quickly"
      },
      {
        label: "optionB",
        value: "Persuade and inspire others to contribute"
      },
      {
        label: "optionC",
        value: "Work patiently and maintain team harmony"
      },
      {
        label: "optionD",
        value: "Analyze all details before making a decision"
      }
    ]
  },
  {
    id: "q6",
    question: "When you lead a school project, what do you prefer?",
    options: [
      {
        label: "optionA",
        value: "Setting ambitious goals and leading from the front"
      },
      {
        label: "optionB",
        value: "Engaging people and ensuring collaboration"
      },
      {
        label: "optionC",
        value: "Maintaining a stable workflow and supporting the team"
      },
      {
        label: "optionD",
        value: "Creating detailed plans and ensuring accuracy"
      }
    ]
  },
  {
    id: "q7",
    question: "What matters most to you in a future job?",
    options: [
      {
        label: "optionA",
        value: "Becoming an expert in my field"
      },
      {
        label: "optionB",
        value: "Leading teams and making decisions"
      },
      {
        label: "optionC",
        value: "Having job security and stability"
      },
      {
        label: "optionD",
        value: "Helping people and making a difference"
      }
    ]
  },
  {
    id: "q8",
    question: "Which kind of job would you choose in future?",
    options: [
      {
        label: "optionA",
        value: "A stable job with a clear career path"
      },
      {
        label: "optionB",
        value: "A high-risk, high-reward opportunity"
      },
    ]
  },
  {
    id: "q9",
    question: "When a teacher corrects your work, what do you do?",
    options: [
      {
        label: "optionA",
        value: "Take it constructively and improve"
      },
      {
        label: "optionB",
        value: "Feel discouraged but eventually bounce back"
      },
      {
        label: "optionC",
        value: "Get defensive and justify your actions"
      }
    ]
  },
  {
    id: "q10",
    question: "What do you do when classmates disagree?",
    options: [
      {
        label: "optionA",
        value: "Address it immediately and resolve the issue"
      },
      {
        label: "optionB",
        value: "Try to mediate and find common ground"
      },
      {
        label: "optionC",
        value: "Avoid confrontation and let it pass"
      }
    ]
  },
  {
    id: "q11",
    question: "Which situation would stress you the most?",
    options: [
      {
        label: "optionA",
        value: "Constantly having to network and socialize"
      },
      {
        label: "optionB",
        value: "Working alone for long periods without interaction"
      },
      {
        label: "optionC",
        value: "Being in an unpredictable and rapidly changing job"
      },
      {
        label: "optionD",
        value: "Doing the same repetitive tasks every day"
      }
    ]
  },
  {
    id: "q12",
    question: "When you set a goal, how do you pursue it?",
    options: [
      {
        label: "optionA",
        value: "Push myself to achieve it, no matter the obstacles"
      },
      {
        label: "optionB",
        value: "Work steadily but adjust if necessary"
      },
      {
        label: "optionC",
        value: "Lose interest if it takes too long"
      },
    ]
  },
  {
    id: "q14",
    question: "What type of work environment suits you best?",
    options: [
      {
        label: "optionA",
        value: "High-pressure, competitive fields"
      },
      {
        label: "optionB",
        value: "Balanced work-life environment"
      },
      {
        label: "optionC",
        value: "Low-stress, stable careers"
      },
    ]
  },
  // Added 23 December 2026, in place of the career setback question (q13). Together with part 1
  // the survey has 30 questions. The server scores these by their exact text (careerPathService).
  {
    id: "q15",
    question: "Which subjects do you enjoy most?",
    options: [
      {
        label: "optionA",
        value: "Biology and Chemistry"
      },
      {
        label: "optionB",
        value: "Mathematics and Physics"
      },
      {
        label: "optionC",
        value: "Literature, Government or History"
      },
      {
        label: "optionD",
        value: "Economics, Commerce or Accounting"
      }
    ]
  },
  {
    id: "q16",
    question: "Which would you most like to do every day?",
    options: [
      {
        label: "optionA",
        value: "Treat sick people and help them get better"
      },
      {
        label: "optionB",
        value: "Prepare medicines, or test samples in a lab"
      },
      {
        label: "optionC",
        value: "Design, build or fix things, or write code"
      },
      {
        label: "optionD",
        value: "Argue a case, advise people, or speak for them"
      },
      {
        label: "optionE",
        value: "Plan money, sell, or run a business"
      }
    ]
  }
]
/** The question as shown on screen. The saved text is unchanged because scoring matches on it. */
export const questionText = (q: { question: string }) => q.question.replace(/^Motivation & Career Drive\s*/, "");
