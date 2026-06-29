/**
 * data/movieScripts.js — Built-in movie scene scripts for practice.
 *
 * Each scene contains:
 *   - id, title, genre, description
 *   - roles: string[] (character names)
 *   - difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
 *   - script: { role, text, emotion, stage_direction }[]
 */

const movieScripts = {
  // ── Scene 1: Titanic — Romantic (Intermediate) ─────────────────────────────
  'titanic-romantic': {
    id: 'titanic-romantic',
    title: 'Titanic — Rose & Jack',
    genre: 'Romance / Drama',
    description:
      'The iconic bow scene. Jack and Rose stand at the bow of the Titanic as the sun sets. Practice romantic, poetic dialogue with emotional depth.',
    roles: ['Jack', 'Rose'],
    difficulty: 'Intermediate',
    script: [
      {
        role: 'Jack',
        text: 'Come on. Come on, close your eyes. Just trust me.',
        emotion: 'tender, excited',
        stage_direction: 'Jack guides Rose to the bow',
      },
      {
        role: 'Rose',
        text: 'Jack, I\'m not sure about this.',
        emotion: 'nervous, trusting',
        stage_direction: 'Rose hesitates',
      },
      {
        role: 'Jack',
        text: 'Just step up onto the railing. Come on, I\'ve got you.',
        emotion: 'encouraging, calm',
        stage_direction: 'Jack helps Rose step up',
      },
      {
        role: 'Rose',
        text: 'I\'m flying, Jack!',
        emotion: 'joyful, free',
        stage_direction: 'Rose spreads her arms, wind in her hair',
      },
      {
        role: 'Jack',
        text: 'I\'m the king of the world!',
        emotion: 'euphoric, triumphant',
        stage_direction: 'Jack shouts to the open sea',
      },
      {
        role: 'Rose',
        text: 'I promise you, I\'ll never let go.',
        emotion: 'deeply sincere, emotional',
        stage_direction: 'Rose looks into Jack\'s eyes',
      },
    ],
  },

  // ── Scene 2: Gladiator — Confrontation (Advanced) ─────────────────────────
  'gladiator-confrontation': {
    id: 'gladiator-confrontation',
    title: 'Gladiator — Maximus vs Commodus',
    genre: 'Action / Drama',
    description:
      'The arena confrontation. Maximus reveals his identity to the Emperor Commodus. Practice commanding authority, suppressed rage, and dramatic delivery.',
    roles: ['Maximus', 'Commodus'],
    difficulty: 'Advanced',
    script: [
      {
        role: 'Commodus',
        text: 'Your name and rank?',
        emotion: 'commanding, arrogant',
        stage_direction: 'Commodus looks down at the gladiator',
      },
      {
        role: 'Maximus',
        text: 'My name is Maximus Decimus Meridius, Commander of the Armies of the North, General of the Felix Legions, loyal servant to the true emperor, Marcus Aurelius. Father to a murdered son, husband to a murdered wife — and I will have my vengeance, in this life or the next.',
        emotion: 'controlled fury, dignified, determined',
        stage_direction: 'Maximus removes his helmet, stares directly at Commodus',
      },
      {
        role: 'Commodus',
        text: 'Today I saw a slave become more powerful than the Emperor of Rome.',
        emotion: 'stunned, threatened, deeply disturbed',
        stage_direction: 'Commodus whispers, shaken',
      },
      {
        role: 'Maximus',
        text: 'The time for honoring yourself will soon be at an end.',
        emotion: 'cold, prophetic, threatening',
        stage_direction: 'Maximus turns away without bowing',
      },
    ],
  },

  // ── Scene 3: The Pursuit of Happyness — Motivational (Beginner) ────────────
  'pursuit-motivation': {
    id: 'pursuit-motivation',
    title: 'Pursuit of Happyness — Chris & His Son',
    genre: 'Drama / Motivational',
    description:
      'Chris Gardner tells his son about dreams and perseverance. Practice heartfelt, emotional dialogue. Great for beginners due to simple but powerful language.',
    roles: ['Chris', 'Christopher'],
    difficulty: 'Beginner',
    script: [
      {
        role: 'Christopher',
        text: 'Hey dad, I\'m gonna be a pro ball player!',
        emotion: 'excited, hopeful',
        stage_direction: 'Boy bounces a basketball',
      },
      {
        role: 'Chris',
        text: 'That\'s good. You practice every day?',
        emotion: 'calm, curious',
        stage_direction: 'Chris watches his son',
      },
      {
        role: 'Christopher',
        text: 'Every single day!',
        emotion: 'enthusiastic',
        stage_direction: '',
      },
      {
        role: 'Chris',
        text: 'Don\'t ever let somebody tell you you can\'t do something. Not even me. You got a dream, you gotta protect it.',
        emotion: 'earnest, powerful, loving',
        stage_direction: 'Chris kneels to eye level with his son',
      },
      {
        role: 'Christopher',
        text: 'Okay.',
        emotion: 'determined, moved',
        stage_direction: '',
      },
      {
        role: 'Chris',
        text: 'People can\'t do something themselves, they wanna tell you you can\'t do it. You want something, go get it. Period.',
        emotion: 'intense, sincere',
        stage_direction: 'Chris holds his son\'s face gently',
      },
    ],
  },

  // ── Scene 4: Office Confrontation — Professional (Intermediate) ────────────
  'office-confrontation': {
    id: 'office-confrontation',
    title: 'Office Drama — Employee vs Boss',
    genre: 'Drama / Professional',
    description:
      'A tense workplace confrontation. Practice formal, assertive English in a professional setting. Perfect for business communication learners.',
    roles: ['Employee', 'Boss'],
    difficulty: 'Intermediate',
    script: [
      {
        role: 'Boss',
        text: 'Close the door. Sit down. We need to talk about the performance report from last quarter.',
        emotion: 'serious, controlled',
        stage_direction: 'Boss steeples fingers on desk',
      },
      {
        role: 'Employee',
        text: 'I understand the numbers weren\'t what we hoped, but I\'d like to explain the circumstances.',
        emotion: 'calm, professional, slightly defensive',
        stage_direction: 'Employee maintains eye contact',
      },
      {
        role: 'Boss',
        text: 'I\'m listening. But understand — the board wants results, not explanations.',
        emotion: 'firm, authoritative',
        stage_direction: '',
      },
      {
        role: 'Employee',
        text: 'With respect, sir, the reasons matter if we\'re going to prevent the same issues going forward.',
        emotion: 'assertive but respectful',
        stage_direction: 'Employee leans slightly forward',
      },
      {
        role: 'Boss',
        text: 'Alright. Make your case. You have three minutes.',
        emotion: 'skeptical but open',
        stage_direction: 'Boss checks watch',
      },
    ],
  },

  // ── Scene 5: First Date — Casual (Beginner) ───────────────────────────────
  'first-date': {
    id: 'first-date',
    title: 'First Date Conversation',
    genre: 'Romance / Comedy',
    description:
      'A light, fun first-date conversation. Perfect for beginners to practice casual English, small talk, and flirting.',
    roles: ['Alex', 'Sam'],
    difficulty: 'Beginner',
    script: [
      {
        role: 'Alex',
        text: 'So, is this place okay? I wasn\'t sure if you liked Italian.',
        emotion: 'nervous, eager to please',
        stage_direction: 'Alex fidgets with the menu',
      },
      {
        role: 'Sam',
        text: 'I love Italian! Especially the pasta. Great choice.',
        emotion: 'warm, reassuring',
        stage_direction: 'Sam smiles',
      },
      {
        role: 'Alex',
        text: 'Phew! I was worried. So, tell me something surprising about yourself.',
        emotion: 'relieved, curious',
        stage_direction: '',
      },
      {
        role: 'Sam',
        text: 'Hmm... I once won a dance competition. Salsa. You?',
        emotion: 'playful, a little proud',
        stage_direction: 'Sam raises an eyebrow',
      },
      {
        role: 'Alex',
        text: 'No way! I have two left feet. I once knocked over an entire display stand in IKEA trying to dance.',
        emotion: 'self-deprecating, funny',
        stage_direction: 'Alex laughs',
      },
      {
        role: 'Sam',
        text: 'That\'s hilarious. Okay, I\'m going to teach you one day.',
        emotion: 'amused, interested',
        stage_direction: '',
      },
    ],
  },
};

module.exports = movieScripts;
