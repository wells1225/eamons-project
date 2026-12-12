'use strict';

const diffieHellman = {
  title: 'Diffie–Hellman',
  description: 'How can Alice and Bob agree on a secret number over a public channel?',
  parameters: ['p = 23', 'g = 5'],
  people: {
    alice: { input: { id: 'a', label: 'Private a', min: 1, max: 21, initial: 6 }, rows: ['Received B', 'Shared s'] },
    bob: { input: { id: 'b', label: 'Private b', min: 1, max: 21, initial: 15 }, rows: ['Received A', 'Shared s'] },
  },
  trace({ a, b }) {
    const power = (base, exponent) => Number(BigInt(base) ** BigInt(exponent) % 23n);
    const A = power(5, a);
    const B = power(5, b);
    const aliceSecret = power(B, a);
    const bobSecret = power(A, b);
    const matches = [];
    if (aliceSecret === A) matches.push('A');
    if (aliceSecret === B) matches.push('B');
    const warning = matches.length
      ? `${aliceSecret} matches public ${matches.join(' and ')}, so the result is not secret.`
      : '';
    return [
      {
        title: 'Agree on public values',
        explanation: 'Everyone can see the prime p and base g. Each person chooses a private exponent. Predict which arrow changes when you edit Alice’s a.',
        formula: 'Prime p · Base g',
        calculation: 'p = 23     g = 5',
        alice: [null, null], bob: [null, null],
      },
      {
        title: 'Alice sends A',
        explanation: 'Alice raises the base to her private exponent. “Mod” takes the remainder after division. Only the remainder goes to Bob.',
        formula: 'A = g^a mod p',
        calculation: `5^${a} mod 23 = ${A}`,
        message: { from: 'alice', symbol: 'A', text: `A = ${A}` },
        alice: [null, null], bob: [A, null],
      },
      {
        title: 'Bob sends B',
        explanation: 'Bob uses his own exponent. Changing Alice’s a leaves B alone. Anyone watching the channel can see A and B.',
        formula: 'B = g^b mod p',
        calculation: `5^${b} mod 23 = ${B}`,
        message: { from: 'bob', symbol: 'B', text: `B = ${B}` },
        alice: [B, null], bob: [A, null],
      },
      {
        title: warning ? 'Alice computes the result' : 'Alice computes the secret',
        explanation: warning
          ? `Alice raises B to her private exponent. ${warning}`
          : 'Alice raises the value she received from Bob to her private exponent. She keeps the result on her side.',
        formula: 's = B^a mod p',
        calculation: `${B}^${a} mod 23 = ${aliceSecret}`,
        alice: [B, aliceSecret], bob: [A, null],
      },
      {
        title: warning ? 'Bob computes the result' : 'Bob computes the secret',
        explanation: warning
          ? `Both get ${bobSecret} because a × b = b × a. ${warning}`
          : `Both get ${bobSecret}. Raising a power to another power multiplies the exponents. Since a × b = b × a, the order makes no difference.`,
        experiment: { id: 'a', value: a === 1 ? 6 : 1, prompt: a === 1 ? 'Change Alice’s exponent' : 'Can a public value equal the result?' },
        formula: 's = A^b mod p',
        calculation: `${A}^${b} mod 23 = ${bobSecret}`,
        alice: [B, aliceSecret], bob: [A, bobSecret],
      },
    ];
  },
};

if (typeof module !== 'undefined') module.exports = diffieHellman;
