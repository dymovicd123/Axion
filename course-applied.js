module.exports = [
    {
        "id": "applied-1",
        "title": "Optimisation",
        "practice": {
            "fence": {
                "keys": [
                    "model",
                    "derivative",
                    "bound",
                    "x",
                    "area"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            60,
                            -2
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            60,
                            -4
                        ]
                    },
                    30,
                    15,
                    450
                ],
                "feedback": "The length is 60 − 2x. A = 60x − 2x²; A′ = 60 − 4x. Compare x = 0, 15 and 30; the maximum is 450 m²."
            },
            "capacity": {
                "keys": [
                    "stationary",
                    "x",
                    "cost"
                ],
                "answer": [
                    8,
                    6,
                    40
                ],
                "feedback": "C′ = 2x − 16, which is negative throughout [0,6]. The stationary point 8 is outside the interval. C(6) = 40."
            },
            "box-design": {
                "keys": [
                    "length",
                    "width",
                    "model",
                    "derivative",
                    "bound",
                    "root1",
                    "root2",
                    "left",
                    "right",
                    "volume",
                    "designA",
                    "designB",
                    "boundB",
                    "volumeB",
                    "loss"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            32,
                            -2
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            20,
                            -2
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            640,
                            -104,
                            4
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            640,
                            -208,
                            12
                        ]
                    },
                    10,
                    4,
                    13.333333333333334,
                    0,
                    0,
                    1152,
                    4,
                    3,
                    3,
                    1092,
                    60
                ],
                "feedback": "V=x(32−2x)(20−2x). V′=12x²−208x+640=4(3x−40)(x−4). The feasible interior root is 4 and the endpoint volumes are zero. Client A gets 1152 cm³. Client B requires 20−2x≥14, hence x≤3; V is increasing on [0,3], so x=3 gives 1092 cm³, 60 cm³ less.",
                "hint": "Express each base dimension by subtracting two cuts. Expand the volume before differentiating.",
                "stages": [
                    {
                        "keys": [
                            "length",
                            "width",
                            "model",
                            "derivative",
                            "bound"
                        ],
                        "hint": "Express each base dimension by subtracting two cuts. Expand the volume before differentiating."
                    },
                    {
                        "keys": [
                            "root1",
                            "root2",
                            "left",
                            "right",
                            "volume"
                        ],
                        "hint": "Solve the quadratic derivative, then use the original volume at each feasible candidate."
                    },
                    {
                        "keys": [
                            "designA",
                            "designB",
                            "boundB",
                            "volumeB",
                            "loss"
                        ],
                        "hint": "Translate the minimum base width into an inequality for x. The optimum can be a boundary."
                    }
                ]
            }
        },
        "assessment": {
            "rectangle": {
                "keys": [
                    "model",
                    "derivative",
                    "x",
                    "area"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            24,
                            -1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            24,
                            -2
                        ]
                    },
                    12,
                    144
                ],
                "feedback": "The length is 24 − x; A′ = 24 − 2x. The maximum is at x = 12 with area 144."
            },
            "boundary": {
                "keys": [
                    "x",
                    "value"
                ],
                "answer": [
                    0,
                    10
                ],
                "feedback": "The interior stationary point x = 3 is a minimum. The endpoint values are 10 and 5, so the maximum is 10 at x = 0."
            },
            "sheet": {
                "keys": [
                    "model",
                    "derivative",
                    "x",
                    "volume"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            900,
                            -120,
                            4
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            900,
                            -240,
                            12
                        ]
                    },
                    5,
                    2000
                ],
                "feedback": "V′ = 12(x − 5)(x − 15). Only 5 is an interior candidate, and both boundary volumes vanish. V(5) = 2000."
            }
        }
    },
    {
        "id": "applied-2",
        "title": "Related rates",
        "practice": {
            "circle": {
                "keys": [
                    "first",
                    "second"
                ],
                "answer": [
                    4,
                    8
                ],
                "feedback": "dA/dt = 2πr dr/dt. Substituting gives 4π and 8π m²/s."
            },
            "ladder-investigation": {
                "keys": [
                    "sample0",
                    "sample1",
                    "speed",
                    "height",
                    "rate",
                    "event",
                    "later",
                    "observed",
                    "average",
                    "difference"
                ],
                "answer": [
                    2,
                    4,
                    2,
                    8,
                    -1.5,
                    3,
                    -2.6666666666666665,
                    6,
                    -2,
                    0.6666666666666666
                ],
                "feedback": "The two measurements give dx/dt=2. From 2x x′+2y y′=0, y′=−xx′/y. At x=6, y=8 and y′=−3/2. When y=6, x=8 and t=(8−2)/2=3; y′=−8/3. The average is (6−8)/(3−2)=−2, differing in magnitude by 2/3 m/s.",
                "hint": "Take readings at exactly 0 and 1 second. Divide the change in x by elapsed time.",
                "stages": [
                    {
                        "keys": [
                            "sample0",
                            "sample1",
                            "speed"
                        ],
                        "hint": "Take readings at exactly 0 and 1 second. Divide the change in x by elapsed time."
                    },
                    {
                        "keys": [
                            "height",
                            "rate",
                            "event",
                            "later"
                        ],
                        "hint": "Use the positive square root for height. Solve for x when y=6, then use your calibrated x(t)."
                    },
                    {
                        "keys": [
                            "observed",
                            "average",
                            "difference"
                        ],
                        "hint": "Average velocity is a difference quotient, whereas instantaneous velocity is a derivative."
                    }
                ]
            },
            "tank": {
                "keys": [
                    "low",
                    "high"
                ],
                "answer": [
                    2,
                    0.5
                ],
                "feedback": "r = h/2, so dV/dt = (πh²/4) dh/dt. Setting this equal to 2π gives dh/dt = 8/h²."
            }
        },
        "assessment": {
            "sphere": {
                "keys": [
                    "k"
                ],
                "answer": [
                    48
                ],
                "feedback": "dV/dt = 4πr² dr/dt = 48π."
            },
            "ladder2": {
                "keys": [
                    "height",
                    "rate"
                ],
                "answer": [
                    4,
                    0.6
                ],
                "feedback": "y = 4 and dx/dt = −0.8, so dy/dt = −(3/4)(−0.8) = 0.6."
            },
            "cylinder": {
                "keys": [
                    "rate"
                ],
                "answer": [
                    -0.25
                ],
                "feedback": "Cross-sectional area is 4π. The net flow is −π, so dh/dt = −1/4."
            }
        }
    },
    {
        "id": "applied-3",
        "title": "Accumulation and motion",
        "practice": {
            "flow": {
                "keys": [
                    "primitive",
                    "change",
                    "final"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            2,
                            2
                        ]
                    },
                    24,
                    34
                ],
                "feedback": "An antiderivative is 2t² + 2t. At 3 it equals 24, so the final amount is 34 L."
            },
            "motion-reconstruction": {
                "keys": [
                    "v0",
                    "v4",
                    "v6",
                    "v9",
                    "zero1",
                    "zero2",
                    "a1",
                    "a2",
                    "a3",
                    "a4",
                    "a5",
                    "change",
                    "distance",
                    "position"
                ],
                "answer": [
                    -4,
                    4,
                    4,
                    -2,
                    2,
                    8,
                    -4,
                    4,
                    8,
                    4,
                    -1,
                    11,
                    21,
                    21
                ],
                "feedback": "The graph crosses zero at 2 and 8 s. Its five signed areas are −4, 4, 8, 4, −1 m. Their sum is 11 m; the sum of absolute values is 21 m. Starting at 10 m gives final position 21 m.",
                "hint": "Use the initial velocity, the end of acceleration, the end of cruising and the final velocity. Time belongs on the horizontal axis.",
                "stages": [
                    {
                        "keys": [
                            "v0",
                            "v4",
                            "v6",
                            "v9"
                        ],
                        "hint": "Use the initial velocity, the end of acceleration, the end of cruising and the final velocity. Time belongs on the horizontal axis."
                    },
                    {
                        "keys": [
                            "zero1",
                            "zero2",
                            "a1",
                            "a2",
                            "a3",
                            "a4",
                            "a5"
                        ],
                        "hint": "For a triangle use half base times height, with the sign of velocity. A zero is where the line crosses the time axis."
                    },
                    {
                        "keys": [
                            "change",
                            "distance",
                            "position"
                        ],
                        "hint": "Add signed areas for displacement and absolute areas for distance. Add displacement to the initial position."
                    }
                ]
            },
            "average": {
                "keys": [
                    "mass",
                    "average"
                ],
                "answer": [
                    12,
                    4
                ],
                "feedback": "The integral is [t³/3 + t]₀³ = 12 kg. Divide by 3 min to get 4 kg/min."
            }
        },
        "assessment": {
            "balance": {
                "keys": [
                    "change",
                    "final"
                ],
                "answer": [
                    8,
                    58
                ],
                "feedback": "Integrate 6 − 2t: [6t − t²]₀⁴ = 8. Add the initial 50."
            },
            "distance": {
                "keys": [
                    "change",
                    "distance"
                ],
                "answer": [
                    0,
                    8
                ],
                "feedback": "The signed triangular areas are +4 and −4, giving displacement 0 and distance 8."
            },
            "acceleration": {
                "keys": [
                    "velocity",
                    "average"
                ],
                "answer": [
                    9,
                    4
                ],
                "feedback": "The velocity change is [t³]₀² = 8. Final velocity is 9; average acceleration is 8/2 = 4."
            }
        }
    },
    {
        "id": "applied-final",
        "title": "Final assessment",
        "practice": {},
        "assessment": {
            "fence4": {
                "keys": [
                    "width",
                    "length",
                    "area"
                ],
                "answer": [
                    18,
                    36,
                    648
                ],
                "feedback": "A = x(72 − 2x); A′ = 72 − 4x, so x = 18, y = 36."
            },
            "cost4": {
                "keys": [
                    "x",
                    "value"
                ],
                "answer": [
                    7,
                    13
                ],
                "feedback": "The stationary point 9 is outside the interval. The function decreases throughout [2,7], so f(7) = 13."
            },
            "rate4": {
                "keys": [
                    "rate"
                ],
                "answer": [
                    6
                ],
                "feedback": "dA/dt = 2s ds/dt = 6."
            },
            "cone4": {
                "keys": [
                    "rate"
                ],
                "answer": [
                    0.75
                ],
                "feedback": "r = 2 and cross-section is 4π; rate = 3π/(4π) = 3/4."
            },
            "motion4": {
                "keys": [
                    "turn",
                    "change",
                    "distance",
                    "position"
                ],
                "answer": [
                    3,
                    -5,
                    13,
                    -3
                ],
                "feedback": "The signed areas are −9 and +4. Displacement = −5, distance = 13 and final position = −3."
            },
            "rateavg": {
                "keys": [
                    "total",
                    "average"
                ],
                "answer": [
                    27,
                    9
                ],
                "feedback": "The integral is [2t³/3 + 3t]₀³ = 27, and average rate is 9."
            }
        }
    }
];
