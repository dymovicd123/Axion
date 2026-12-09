(function (root, factory) {
    const model = factory();
    if (typeof module === 'object' && module.exports) module.exports = model;
    else root.MotionMath = model;
})(typeof window === 'undefined' ? null : window, function () {
    'use strict';
    const anchor = 3;
    const windows = [1, 0.5, 0.1];
    const horizons = [0.1, 0.25, 0.5];
    const position = t => t * t;
    const uniform = t => 4 * t;
    const turn = t => 8 - 3 * Math.abs(t - 2);
    const tidy = n => Number(n.toFixed(5));
    function sample(h) {
        const t = anchor + h, displacement = tidy(position(t) - position(anchor));
        return { h, t: tidy(t), position: tidy(position(t)), displacement, rate: h ? tidy(displacement / h) : null };
    }
    function forecast(h) {
        const prediction = 9 + 6 * h, actual = position(anchor + h);
        return { prediction: tidy(prediction), actual: tidy(actual), error: tidy(actual - prediction) };
    }
    const tolerance = 0.1;
    function result(correct, feedback) {
        return { correct, fields: {}, feedback, diagnostic: correct ? null : feedback, hint: correct ? null : feedback };
    }
    const finite = value => typeof value === 'number' ? Number.isFinite(value)
        : typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value));
    function grade(id, a) {
        switch (id) {
        case 'camera':
            if (a.claim !== 'average') return result(false, a.claim === 'steady' ? 'A steady cart fits the photographs. Check whether an accelerating cart can reach the same final mark.' : 'A photograph at 3 s would tell you position. Two endpoint photographs determine only the average over the four seconds.');
            if (![1, 2, 3].includes(a.frame)) return result(false, 'The two paths meet at both endpoints. Inspect an interior frame where the paths are separated.');
            if (a.trace !== 'B') return result(false, 'At ' + a.frame + ' s, the photograph puts the cart at ' + position(a.frame) + ' m. Compare that with the position on each path.');
            return result(true, 'Both runs cover 16 m in 4 s. Only run B matches the extra frame. The average velocity was 4 m/s for either run.');
        case 'tangent': {
            const offsets = Array.isArray(a.offsets) ? a.offsets.filter(h => windows.includes(Math.abs(h))) : [];
            if (!offsets.some(h => h < 0) || !offsets.some(h => h > 0)) return result(false, 'Compare a frame before 3 s with a frame after 3 s. A two-sided rate has to fit both approaches.');
            if (!finite(a.slope)) return result(false, 'Place the tangent handle or enter the rise you predict for one second.');
            const m = Number(a.slope);
            if (Math.abs(m - 6) > 0.025) {
                if (offsets.some(h => Math.abs(sample(h).rate - m) < 0.001)) return result(false, 'That slope belongs to one measured interval. Look between the left and right readings as both intervals shrink.');
                return result(false, m === 9 ? 'Nine metres is the cart’s position at 3 s. The tangent measures metres gained per second.' : 'Your line is ' + (m < 6 ? 'too shallow' : 'too steep') + ' near the fixed point. Compare the closest left and right slopes.');
            }
            return result(true, 'The two families of secants approach 6 m/s. Your line passes through (3, 9) with that slope.');
        }
        case 'gate': {
            if (!horizons.includes(a.horizon)) return result(false, 'Choose a candidate frame before filing the camera plan.');
            const values = Array.isArray(a.trials) ? a.trials.filter(h => horizons.includes(h)) : [];
            if (!values.includes(a.horizon)) return result(false, 'Take the selected frame so you can compare the error with the 10 cm tolerance.');
            if (forecast(a.horizon).error > tolerance) return result(false, 'The cart is outside this capture band. A shorter forecast gives the curve less time to bend away from the tangent.');
            if (a.horizon < 0.25) return result(false, 'This frame is inside the band. Test the next later frame before deciding where the limit lies.');
            if (!values.includes(0.5)) return result(false, 'Your selected frame works. Test the later candidate to establish that this is the last one inside the band, then select your choice again.');
            return result(true, 'At +0.25 s the miss is 6.25 cm. At +0.50 s it is 25 cm. Of the offered frames, +0.25 s is the last within 10 cm.');
        }
        case 'report-rate':
            return result(a.value === 'mean', a.value === 'mean' ? 'Returning to the starting mark gives zero displacement and zero mean velocity.' : 'The cart travels 12 m and ends where it began. Compare total distance with signed displacement.');
        case 'report-corner':
            if (a.value !== 'undefined') return result(false, a.value === 'zero' ? 'A symmetric window averages the trip out and back. Examine a window entirely before the turn and another entirely after it.' : 'The magnitude of velocity is 3 m/s on each leg. Look at their directions to decide whether the signed velocities agree.');
            if (a.reason !== 'opposite') return result(false, 'A sharp-looking graph is a clue. Compare the two one-sided slopes to justify your verdict.');
            return result(true, 'The left-hand velocity is +3 m/s and the right-hand velocity is −3 m/s. This idealised trace has no two-sided derivative at the turn.');
        case 'report-forecast':
            if (!finite(a.estimate) || Math.abs(Number(a.estimate) - 59.5) > 0.00001) return result(false, Number(a.estimate) === 60.5 ? 'Cooling gives a negative change. Combine the starting temperature with a signed change over a quarter of a minute.' : 'Multiply the rate in °C/min by the elapsed time in minutes, then add that change to 60 °C.');
            if (a.certainty !== 'estimate') return result(false, 'An instantaneous cooling rate describes one moment. What else would you need to know to promise the exact future temperature?');
            return result(true, '60 + (−2)(0.25) = 59.5 °C is a local estimate. The cooling rate can change after the initial reading.');
        default:
            throw Error('Unknown investigation.');
        }
    }
    return { anchor, windows, horizons, tolerance, position, uniform, turn, tidy, sample, forecast, grade };
});
