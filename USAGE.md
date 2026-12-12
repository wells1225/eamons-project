# Try Eamon’s Cipher Lab

On Windows, [download the launcher](README.md#run-on-windows) and open it. If you have the source files, open `index.html` in a modern browser with JavaScript enabled. Keep `assets`, `lessons`, `lab.js`, and `styles.css` beside it. The lessons work offline without a server or installation.

Use invented numbers only. The lab shows both participants’ private values so you can follow the arithmetic. These textbook examples cannot protect real data.

## Agree on a number

1. Open **Diffie–Hellman**. Alice and Bob use the same public prime 23 and base 5.
2. Select the dashed **A** arrow. Alice sends 8. Select **B** to see Bob send 19.
3. Choose step 5 in **Math explorer**. Both sides show 2. The shared number never crossed the public channel.
4. Change Alice’s **Private a** from 6 to 7. The old results disappear. Press **Play** to see 17 and 19 cross the channel. Both sides now get 15.
5. Select **Try a = 1** in the last step. Choose step 5 again. Both sides get 19, the number Bob already sent. Anyone watching the channel can see that number.

## Send a number

1. Choose **RSA**. Alice starts with a message, 7. The lab shows Bob’s private primes 5 and 11 so you can check the math.
2. Choose step 3. Bob sends his public key, the pair 55 and 3.
3. Move to step 4. Alice sends the ciphertext 13. In the equation, “mod 55” means take the remainder after division by 55.
4. Move to step 5. Bob uses his private exponent 27 to recover 7. Select **Try m = 11**. Move to step 4 again and compare the ciphertext with the message.

## Explore a curve

1. Choose **ECC** and select **Real curve**. Follow the line through P and Q. The dashed segment reflects the third intersection across the x-axis to give the sum R.
2. Select **2P**. The tangent takes the place of the line through two distinct points. The displayed coordinates are rounded.
3. Switch to **Finite field**. Each dot solves the equation using remainders modulo 17. The real coordinates stay in the geometry view. Here, division means multiplication by a modular inverse.
4. Choose step 2 to add (5, 1) and (6, 3). The orange ring marks (10, 6). Step 3 doubles (5, 1) to get (6, 3).
5. Select **Q** and tap (5, 16), or choose it in the Q list. Return to step 2. The opposite points add to ∞, the identity point. It has no dot on the grid.
6. Try other coefficients from −9 to 9 and another prime. A singular curve breaks the point rules. Change a coefficient or choose **Restore example**.

## Agree on a point

1. In **ECC**, choose **Restore example**. The public base G is (5, 1). Its order is 19, so adding 19 copies of G gives ∞.
2. Choose step 4. Alice adds three copies of G to make A = (10, 6). Drag the slider to see each multiple on the grid. Changing practice points P and Q leaves G alone.
3. Select the **A** and **B** arrows. Bob sends B = (0, 6). Only the public points travel.
4. Move to step 8. Alice computes 3B and Bob computes 7A. Both get 21G, which equals 2G or (6, 3).
5. Set Alice’s multiplier to 1. At step 8 the result matches a public point. If an exchange gives ∞, try different multipliers.

## Use the controls

- Select an arrow or a numbered step to pause and inspect its calculation. Solid arrows show sent values.
- Outside an input or a list, press **←** or **→** to move one step. Press **Space** on the page to play or pause. On a focused button, **Space** activates that button.
- Press **Reset** to rewind and keep your values. Switching lessons or reloading restores the starting values.
- Enter whole numbers in the ranges shown. Fix a highlighted field to resume the lesson.
- Use **How to use** for a reminder. Press **Escape** to close it.
