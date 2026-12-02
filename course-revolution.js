module.exports = [
    {
        "id": "revolution-1",
        "title": "Disks and slicing",
        "practice": {
            "disk-radius": {
                "keys": [
                    "radius",
                    "sample"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            5,
                            -1
                        ],
                        "variable": "y"
                    },
                    2
                ],
                "feedback": "The radius is the horizontal distance from x=0 to x=5−y; at y=3 it is 2."
            },
            "disk-integral": {
                "keys": [
                    "area",
                    "primitive",
                    "volume"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            0,
                            4
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            0,
                            0,
                            1.3333333333333333
                        ]
                    },
                    36
                ],
                "feedback": "R=2x. Integrate 4x² to get 4x³/3; evaluating at 3 gives 36."
            },
            "disk-build": {
                "keys": [
                    "axis",
                    "direction",
                    "method",
                    "first",
                    "second",
                    "radius",
                    "sampleR",
                    "lower",
                    "upper",
                    "integrand",
                    "mask4",
                    "mask8",
                    "estimate4",
                    "estimate8",
                    "primitive",
                    "volume"
                ],
                "answer": [
                    "y-axis",
                    "horizontal",
                    "disk",
                    "B",
                    "D",
                    {
                        "type": "polynomial",
                        "coefficients": [
                            1,
                            1
                        ],
                        "variable": "y"
                    },
                    3,
                    0,
                    3,
                    {
                        "type": "polynomial",
                        "coefficients": [
                            1,
                            2,
                            1
                        ],
                        "variable": "y"
                    },
                    "1111",
                    "11111111",
                    20.859375,
                    20.96484375,
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            1,
                            1,
                            0.3333333333333333
                        ],
                        "variable": "y"
                    },
                    21
                ],
                "feedback": "Horizontal strips reach the y-axis. R(y)=y+1. Integrating (y+1)² from 0 to 3 gives 21π. Midpoint sums converge from below.",
                "stages": [
                    {
                        "keys": [
                            "axis",
                            "direction",
                            "method",
                            "first",
                            "second"
                        ],
                        "hint": "Check the axis, strip orientation and two endpoints. Distances are measured from the actual axis."
                    },
                    {
                        "keys": [
                            "radius",
                            "sampleR",
                            "lower",
                            "upper",
                            "integrand"
                        ],
                        "hint": "Check the distance from the axis, the second dimension if required, and the integration variable. The integrand excludes π."
                    },
                    {
                        "keys": [
                            "mask4",
                            "mask8",
                            "estimate4",
                            "estimate8",
                            "primitive",
                            "volume"
                        ],
                        "hint": "Complete both partitions, compare the exact sums, and evaluate the antiderivative at both endpoints."
                    }
                ]
            }
        },
        "assessment": {
            "disk-a": {
                "keys": [
                    "radius",
                    "r"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            3,
                            -1
                        ]
                    },
                    1
                ],
                "feedback": "The axis is y=0, so R=3−x and R(2)=1."
            },
            "disk-b": {
                "keys": [
                    "area",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            9,
                            -6,
                            1
                        ]
                    },
                    8.666666666666666
                ],
                "feedback": "Integrate 9−6x+x² over [0,2]: 18−12+8/3=26/3."
            },
            "disk-c": {
                "keys": [
                    "variable",
                    "v"
                ],
                "answer": [
                    "y",
                    16
                ],
                "feedback": "The horizontal segments form disks of radius 2; integrate 4 with respect to y over [0,4]."
            }
        }
    },
    {
        "id": "revolution-2",
        "title": "Washers and shifted axes",
        "practice": {
            "washer-radius": {
                "keys": [
                    "outer",
                    "inner",
                    "area"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            2,
                            1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            3,
                            4,
                            1
                        ]
                    }
                ],
                "feedback": "R=x+2, r=1. Subtract the squares, giving x²+4x+3."
            },
            "washer-shift": {
                "keys": [
                    "outer",
                    "inner",
                    "area",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            5,
                            -1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            4,
                            -1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            9,
                            -2
                        ]
                    },
                    14
                ],
                "feedback": "The lower boundary is farther from y=5: R=5−x and r=4−x. Area/π=9−2x, so V/π=18−4=14."
            },
            "washer-model": {
                "keys": [
                    "axis",
                    "direction",
                    "method",
                    "first",
                    "second",
                    "radius",
                    "secondFunction",
                    "sampleR",
                    "sampleOther",
                    "lower",
                    "upper",
                    "integrand",
                    "mask4",
                    "mask8",
                    "estimate4",
                    "estimate8",
                    "primitive",
                    "volume"
                ],
                "answer": [
                    "y=-1",
                    "vertical",
                    "washer",
                    "C",
                    "A",
                    {
                        "type": "polynomial",
                        "coefficients": [
                            3,
                            1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            1,
                            1
                        ]
                    },
                    4,
                    2,
                    0,
                    2,
                    {
                        "type": "polynomial",
                        "coefficients": [
                            8,
                            4
                        ]
                    },
                    "1111",
                    "11111111",
                    24,
                    24,
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            8,
                            2
                        ]
                    },
                    24
                ],
                "feedback": "R=x+3, r=x+1, and R²−r²=4x+8. The integral over [0,2] is 24π. Midpoint sums are exact for this linear cross-sectional area.",
                "stages": [
                    {
                        "keys": [
                            "axis",
                            "direction",
                            "method",
                            "first",
                            "second"
                        ],
                        "hint": "Check the axis, strip orientation and two endpoints. Distances are measured from the actual axis."
                    },
                    {
                        "keys": [
                            "radius",
                            "secondFunction",
                            "sampleR",
                            "sampleOther",
                            "lower",
                            "upper",
                            "integrand"
                        ],
                        "hint": "Check the distance from the axis, the second dimension if required, and the integration variable. The integrand excludes π."
                    },
                    {
                        "keys": [
                            "mask4",
                            "mask8",
                            "estimate4",
                            "estimate8",
                            "primitive",
                            "volume"
                        ],
                        "hint": "Complete both partitions, compare the exact sums, and evaluate the antiderivative at both endpoints."
                    }
                ]
            },
            "hollow-design": {
                "keys": [
                    "start",
                    "end",
                    "inner",
                    "outer",
                    "integrand",
                    "volume"
                ],
                "designModel": true,
                "feedback": "The radius functions, integrand and exact volume satisfy the design brief.",
                "hint": "Use a linear outer radius through the two chosen endpoints and subtract the squared constant inner radius."
            }
        },
        "assessment": {
            "washer-a": {
                "keys": [
                    "area"
                ],
                "answer": [
                    32
                ],
                "feedback": "36−4=32, not (6−2)²."
            },
            "washer-b": {
                "keys": [
                    "outer",
                    "inner",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            2,
                            1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            1
                        ]
                    },
                    5.333333333333333
                ],
                "feedback": "R=x+2 and r=1. Integrate x²+4x+3 from 0 to 1 to get 16/3."
            },
            "washer-c": {
                "keys": [
                    "inner",
                    "outer",
                    "v"
                ],
                "answer": [
                    0,
                    3,
                    36
                ],
                "feedback": "There is no hole because the segment crosses the axis. R=3 and V/π=9·4=36."
            }
        }
    },
    {
        "id": "revolution-3",
        "title": "Cylindrical shells and method selection",
        "practice": {
            "shell-height": {
                "keys": [
                    "radius",
                    "height",
                    "area",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            0,
                            2
                        ]
                    },
                    17.333333333333332
                ],
                "feedback": "r=x and h=x, so V/π=∫₁³2x²dx=52/3."
            },
            "shell-shift": {
                "keys": [
                    "radius",
                    "height",
                    "area",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            1,
                            1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            1,
                            1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            2,
                            4,
                            2
                        ]
                    },
                    17.333333333333332
                ],
                "feedback": "r=x+1 and h=x+1. Integrate 2(x+1)² over [0,2] to get 52/3."
            },
            "shell-compare": {
                "keys": [
                    "axis",
                    "direction",
                    "method",
                    "first",
                    "second",
                    "radius",
                    "secondFunction",
                    "sampleR",
                    "sampleOther",
                    "lower",
                    "upper",
                    "integrand",
                    "mask4",
                    "mask8",
                    "estimate4",
                    "estimate8",
                    "primitive",
                    "volume",
                    "diskArea",
                    "diskLow",
                    "diskHigh",
                    "diskVolume"
                ],
                "answer": [
                    "y-axis",
                    "vertical",
                    "shell",
                    "D",
                    "B",
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            4,
                            0,
                            -1
                        ]
                    },
                    1,
                    3,
                    0,
                    2,
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            8,
                            0,
                            -2
                        ]
                    },
                    "1111",
                    "11111111",
                    8.25,
                    8.0625,
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            0,
                            4,
                            0,
                            -0.5
                        ]
                    },
                    8,
                    {
                        "type": "polynomial",
                        "coefficients": [
                            4,
                            -1
                        ],
                        "variable": "y"
                    },
                    0,
                    4,
                    8
                ],
                "feedback": "Shells give ∫₀²(8x−2x³)dx=8. Disks have squared radius 4−y, so ∫₀⁴(4−y)dy=8. Both volumes are 8π.",
                "stages": [
                    {
                        "keys": [
                            "axis",
                            "direction",
                            "method",
                            "first",
                            "second"
                        ],
                        "hint": "Check the axis, strip orientation and two endpoints. Distances are measured from the actual axis."
                    },
                    {
                        "keys": [
                            "radius",
                            "secondFunction",
                            "sampleR",
                            "sampleOther",
                            "lower",
                            "upper",
                            "integrand"
                        ],
                        "hint": "Check the distance from the axis, the second dimension if required, and the integration variable. The integrand excludes π."
                    },
                    {
                        "keys": [
                            "mask4",
                            "mask8",
                            "estimate4",
                            "estimate8",
                            "primitive",
                            "volume"
                        ],
                        "hint": "Complete both partitions, compare the exact sums, and evaluate the antiderivative at both endpoints."
                    },
                    {
                        "keys": [
                            "diskArea",
                            "diskLow",
                            "diskHigh",
                            "diskVolume"
                        ],
                        "hint": "Use horizontal disks: express x² using the boundary equation and integrate with respect to y."
                    }
                ]
            }
        },
        "assessment": {
            "shell-a": {
                "keys": [
                    "radius",
                    "height",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            1
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            4,
                            -1
                        ]
                    },
                    10.666666666666666
                ],
                "feedback": "r=x, h=4−x; ∫₀²(8x−2x²)dx=32/3."
            },
            "shell-b": {
                "keys": [
                    "direction",
                    "variable"
                ],
                "answer": [
                    "horizontal",
                    "y"
                ],
                "feedback": "Shell strips are parallel to the x-axis, indexed by y."
            },
            "shell-c": {
                "keys": [
                    "shell",
                    "disk",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            18,
                            0,
                            -2
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            9,
                            -1
                        ],
                        "variable": "y"
                    },
                    40.5
                ],
                "feedback": "Shells: 2x(9−x²). Disks: R²=9−y. Both integrals give 81/2."
            }
        }
    },
    {
        "id": "revolution-final",
        "title": "Final assessment",
        "practice": {},
        "assessment": {
            "final-disk": {
                "keys": [
                    "radius",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            2
                        ],
                        "variable": "y"
                    },
                    10.666666666666666
                ],
                "feedback": "R=2y; ∫₀²4y²dy=32/3."
            },
            "final-disk2": {
                "keys": [
                    "area",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            1,
                            0,
                            2,
                            0,
                            1
                        ]
                    },
                    1.8666666666666667
                ],
                "feedback": "Integrate x⁴+2x²+1 from 0 to 1: 1/5+2/3+1=28/15."
            },
            "final-washer": {
                "keys": [
                    "v"
                ],
                "answer": [
                    36
                ],
                "feedback": "3(16−4)=36."
            },
            "final-shift": {
                "keys": [
                    "outer",
                    "inner",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            3
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            3,
                            -1
                        ]
                    },
                    9.333333333333334
                ],
                "feedback": "R=3, r=3−x. Integrate 6x−x² from 0 to 2: 12−8/3=28/3."
            },
            "final-shell": {
                "keys": [
                    "integrand",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            0,
                            4
                        ]
                    },
                    10.666666666666666
                ],
                "feedback": "2x(2x)=4x²; integral 32/3."
            },
            "final-compare": {
                "keys": [
                    "shell",
                    "disk",
                    "v"
                ],
                "answer": [
                    {
                        "type": "polynomial",
                        "coefficients": [
                            0,
                            8,
                            -2
                        ]
                    },
                    {
                        "type": "polynomial",
                        "coefficients": [
                            16,
                            -8,
                            1
                        ],
                        "variable": "y"
                    },
                    21.333333333333332
                ],
                "feedback": "Shells integrate 8x−2x²; disks integrate (4−y)². Both give 64/3."
            }
        }
    }
];

const workshops = [
    ['reconstruct-solid', 'reconstruct', ['stations','radius','area','volume']],
    ['design-spacer', 'component', ['left','middle','right','part1','part2','part3','total']],
    ['survey-volume', 'survey', ['coarse','partition','estimate','error']]
];
for (const [i,[id,rotationWorkshop,keys]] of workshops.entries()) {
    module.exports[i].practice[id] = {rotationWorkshop,keys};
}
