// Character policies, standings and play statistics for the 32 regulars.
import { deepFreeze } from '../core/engine.mjs';
export const ROSTER_VERSION = 'balanced-v2';
export const RANKING_METADATA = deepFreeze({
  "version": "character-ranking-v1",
  "seed": "character-ranking-20261013-v1",
  "rulesVersion": "v4-25-100.1",
  "engineVersion": "0.2.0",
  "matchesPerOpponent": 40,
  "pairs": 496,
  "plannedMatches": 19840,
  "completedMatches": 19767,
  "stoppedMatches": 73,
  "rounds": 139531
});
export const ROSTER = deepFreeze([
  {
    "definition": {
      "family": "preference",
      "id": "candidate-251",
      "counting": {
        "mode": "limited",
        "memoryEvents": 4
      },
      "parameters": {
        "futureWeight": 1,
        "pickupMargin": 0,
        "riskSet": 10,
        "riskRun": 4.8,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 0,
        "setBias": 0,
        "rankBias": 2,
        "pickupBias": 0,
        "uncertaintyWeight": 0,
        "missAversion": 8
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 1,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 832,
      "losses": 408,
      "winRate": 0.6709677419354839,
      "averageScoreDifference": 28.986290322580643
    },
    "play": {
      "rounds": 7624,
      "openingOpportunities": 6103,
      "passes": 3532,
      "discardDrawOpportunities": 70252,
      "discardDraws": 20914,
      "stockDraws": 47336,
      "immediateStockDiscards": 20153,
      "knockOpportunities": 23755,
      "knocks": 2184,
      "gins": 2122,
      "undercutsSuffered": 31,
      "pickedByOpponent": 18094,
      "discards": 68250
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-205",
      "counting": {
        "mode": "limited",
        "memoryEvents": 16
      },
      "parameters": {
        "futureWeight": 0,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 0,
        "setBias": 2,
        "rankBias": 0.5,
        "pickupBias": 0,
        "uncertaintyWeight": 0.4,
        "missAversion": 8
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 2,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 828,
      "losses": 412,
      "winRate": 0.667741935483871,
      "averageScoreDifference": 28.07016129032258
    },
    "play": {
      "rounds": 7811,
      "openingOpportunities": 6346,
      "passes": 2399,
      "discardDrawOpportunities": 71955,
      "discardDraws": 23631,
      "stockDraws": 47033,
      "immediateStockDiscards": 22194,
      "knockOpportunities": 23967,
      "knocks": 2171,
      "gins": 2104,
      "undercutsSuffered": 38,
      "pickedByOpponent": 18385,
      "discards": 70664
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-028",
      "counting": {
        "mode": "limited",
        "memoryEvents": 8
      },
      "parameters": {
        "futureWeight": 1,
        "pickupMargin": 0,
        "riskSet": 5,
        "riskRun": 2.4,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 0,
        "setBias": 4,
        "rankBias": 0,
        "pickupBias": 0,
        "uncertaintyWeight": 0,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 3,
      "attempted": 1240,
      "completed": 1239,
      "stopped": 1,
      "wins": 816,
      "losses": 423,
      "winRate": 0.6585956416464891,
      "averageScoreDifference": 25.444713478611785
    },
    "play": {
      "rounds": 7401,
      "openingOpportunities": 5856,
      "passes": 3991,
      "discardDrawOpportunities": 66326,
      "discardDraws": 14630,
      "stockDraws": 49277,
      "immediateStockDiscards": 22073,
      "knockOpportunities": 23365,
      "knocks": 2176,
      "gins": 2106,
      "undercutsSuffered": 44,
      "pickedByOpponent": 18070,
      "discards": 63907
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-254",
      "counting": {
        "mode": "full"
      },
      "parameters": {
        "futureWeight": 3,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 0,
        "setBias": 0,
        "rankBias": 0,
        "pickupBias": 0,
        "uncertaintyWeight": -0.8,
        "missAversion": 8
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 4,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 783,
      "losses": 457,
      "winRate": 0.6314516129032258,
      "averageScoreDifference": 21.155645161290323
    },
    "play": {
      "rounds": 7481,
      "openingOpportunities": 6008,
      "passes": 4722,
      "discardDrawOpportunities": 66819,
      "discardDraws": 13584,
      "stockDraws": 50416,
      "immediateStockDiscards": 19850,
      "knockOpportunities": 23405,
      "knocks": 2118,
      "gins": 2079,
      "undercutsSuffered": 20,
      "pickedByOpponent": 18887,
      "discards": 64000
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-252",
      "counting": {
        "mode": "limited",
        "memoryEvents": 8
      },
      "parameters": {
        "futureWeight": 0,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 4,
        "setBias": 0,
        "rankBias": 2,
        "pickupBias": 0,
        "uncertaintyWeight": 0,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 5,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 759,
      "losses": 481,
      "winRate": 0.6120967741935484,
      "averageScoreDifference": 19.759677419354837
    },
    "play": {
      "rounds": 7353,
      "openingOpportunities": 5907,
      "passes": 4328,
      "discardDrawOpportunities": 65699,
      "discardDraws": 14542,
      "stockDraws": 48548,
      "immediateStockDiscards": 20968,
      "knockOpportunities": 21518,
      "knocks": 2106,
      "gins": 2061,
      "undercutsSuffered": 22,
      "pickedByOpponent": 17558,
      "discards": 63090
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-159",
      "counting": {
        "mode": "off"
      },
      "parameters": {
        "futureWeight": 2,
        "pickupMargin": 0,
        "riskSet": 0,
        "riskRun": 0,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": -1,
        "setBias": 4,
        "rankBias": -2,
        "pickupBias": 3,
        "uncertaintyWeight": 0.2,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 6,
      "attempted": 1240,
      "completed": 1213,
      "stopped": 27,
      "wins": 702,
      "losses": 511,
      "winRate": 0.5787304204451772,
      "averageScoreDifference": 13.215993404781534
    },
    "play": {
      "rounds": 7650,
      "openingOpportunities": 6263,
      "passes": 2657,
      "discardDrawOpportunities": 68668,
      "discardDraws": 25036,
      "stockDraws": 42260,
      "immediateStockDiscards": 20167,
      "knockOpportunities": 22980,
      "knocks": 1945,
      "gins": 1901,
      "undercutsSuffered": 25,
      "pickedByOpponent": 18822,
      "discards": 67296
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-137",
      "counting": {
        "mode": "limited",
        "memoryEvents": 4
      },
      "parameters": {
        "futureWeight": 3,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 1,
        "setBias": -1,
        "rankBias": -1,
        "pickupBias": 0,
        "uncertaintyWeight": 0.8,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 7,
      "attempted": 1240,
      "completed": 1232,
      "stopped": 8,
      "wins": 708,
      "losses": 524,
      "winRate": 0.5746753246753247,
      "averageScoreDifference": 12.202922077922079
    },
    "play": {
      "rounds": 7557,
      "openingOpportunities": 6191,
      "passes": 1934,
      "discardDrawOpportunities": 72460,
      "discardDraws": 30604,
      "stockDraws": 40890,
      "immediateStockDiscards": 17845,
      "knockOpportunities": 23337,
      "knocks": 1938,
      "gins": 1883,
      "undercutsSuffered": 28,
      "pickedByOpponent": 19204,
      "discards": 71494
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-131",
      "counting": {
        "mode": "limited",
        "memoryEvents": 4
      },
      "parameters": {
        "futureWeight": 0.5,
        "pickupMargin": 0,
        "riskSet": 10,
        "riskRun": 4.8,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 0,
        "setBias": -2,
        "rankBias": 0,
        "pickupBias": -0.5,
        "uncertaintyWeight": 0.8,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 8,
      "attempted": 1240,
      "completed": 1238,
      "stopped": 2,
      "wins": 675,
      "losses": 563,
      "winRate": 0.5452342487883683,
      "averageScoreDifference": 8.023424878836833
    },
    "play": {
      "rounds": 7786,
      "openingOpportunities": 6373,
      "passes": 1838,
      "discardDrawOpportunities": 76127,
      "discardDraws": 24131,
      "stockDraws": 51104,
      "immediateStockDiscards": 23649,
      "knockOpportunities": 23638,
      "knocks": 1753,
      "gins": 1642,
      "undercutsSuffered": 58,
      "pickedByOpponent": 17720,
      "discards": 75235
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-141",
      "counting": {
        "mode": "off"
      },
      "parameters": {
        "futureWeight": 3,
        "pickupMargin": 0,
        "riskSet": 0,
        "riskRun": 0,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 4,
        "setBias": 0,
        "rankBias": 0,
        "pickupBias": 0,
        "uncertaintyWeight": 0,
        "missAversion": 8
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 9,
      "attempted": 1240,
      "completed": 1225,
      "stopped": 15,
      "wins": 659,
      "losses": 566,
      "winRate": 0.5379591836734694,
      "averageScoreDifference": 6.466938775510204
    },
    "play": {
      "rounds": 7251,
      "openingOpportunities": 5907,
      "passes": 3258,
      "discardDrawOpportunities": 64066,
      "discardDraws": 21131,
      "stockDraws": 41106,
      "immediateStockDiscards": 17566,
      "knockOpportunities": 20111,
      "knocks": 1987,
      "gins": 1962,
      "undercutsSuffered": 14,
      "pickedByOpponent": 19818,
      "discards": 62237
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-163",
      "counting": {
        "mode": "limited",
        "memoryEvents": 16
      },
      "parameters": {
        "futureWeight": 1,
        "pickupMargin": 0,
        "riskSet": 5,
        "riskRun": 2.4,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 1,
        "setBias": -2,
        "rankBias": -0.5,
        "pickupBias": -3,
        "uncertaintyWeight": 0.2,
        "missAversion": 1
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 10,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 660,
      "losses": 580,
      "winRate": 0.532258064516129,
      "averageScoreDifference": 5.985483870967742
    },
    "play": {
      "rounds": 7936,
      "openingOpportunities": 6466,
      "passes": 4678,
      "discardDrawOpportunities": 75940,
      "discardDraws": 12025,
      "stockDraws": 61235,
      "immediateStockDiscards": 26281,
      "knockOpportunities": 25073,
      "knocks": 1739,
      "gins": 1566,
      "undercutsSuffered": 103,
      "pickedByOpponent": 18423,
      "discards": 73260
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-214",
      "counting": {
        "mode": "limited",
        "memoryEvents": 2
      },
      "parameters": {
        "futureWeight": 2,
        "pickupMargin": 0,
        "riskSet": 5,
        "riskRun": 2.4,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": -2,
        "setBias": 4,
        "rankBias": 0,
        "pickupBias": -1.5,
        "uncertaintyWeight": 0.2,
        "missAversion": 8
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 11,
      "attempted": 1240,
      "completed": 1238,
      "stopped": 2,
      "wins": 656,
      "losses": 582,
      "winRate": 0.529886914378029,
      "averageScoreDifference": 6.8222940226171245
    },
    "play": {
      "rounds": 7593,
      "openingOpportunities": 6176,
      "passes": 3481,
      "discardDrawOpportunities": 68328,
      "discardDraws": 19291,
      "stockDraws": 47123,
      "immediateStockDiscards": 21589,
      "knockOpportunities": 22103,
      "knocks": 1976,
      "gins": 1913,
      "undercutsSuffered": 43,
      "pickedByOpponent": 19559,
      "discards": 66414
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-242",
      "counting": {
        "mode": "full"
      },
      "parameters": {
        "futureWeight": 1,
        "pickupMargin": 0,
        "riskSet": 0,
        "riskRun": 0,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 10,
        "lateAfterTurns": 0,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 0,
        "setBias": 0,
        "rankBias": -2,
        "pickupBias": 0,
        "uncertaintyWeight": -0.8,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 12,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 654,
      "losses": 586,
      "winRate": 0.5274193548387097,
      "averageScoreDifference": 4.148387096774194
    },
    "play": {
      "rounds": 10436,
      "openingOpportunities": 7582,
      "passes": 6174,
      "discardDrawOpportunities": 71930,
      "discardDraws": 11320,
      "stockDraws": 56301,
      "immediateStockDiscards": 19162,
      "knockOpportunities": 7672,
      "knocks": 7672,
      "gins": 170,
      "undercutsSuffered": 1514,
      "pickedByOpponent": 11543,
      "discards": 67621
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-181",
      "counting": {
        "mode": "limited",
        "memoryEvents": 16
      },
      "parameters": {
        "futureWeight": 2,
        "pickupMargin": 0,
        "riskSet": 1.25,
        "riskRun": 0.6,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 3,
        "lateAfterTurns": 20,
        "lateStock": 8
      },
      "preferences": {
        "runBias": 2,
        "setBias": 0,
        "rankBias": 1,
        "pickupBias": 0,
        "uncertaintyWeight": -0.8,
        "missAversion": 1
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 13,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 642,
      "losses": 598,
      "winRate": 0.5177419354838709,
      "averageScoreDifference": 1.3798387096774194
    },
    "play": {
      "rounds": 8851,
      "openingOpportunities": 6785,
      "passes": 5669,
      "discardDrawOpportunities": 70597,
      "discardDraws": 12200,
      "stockDraws": 54635,
      "immediateStockDiscards": 21066,
      "knockOpportunities": 19196,
      "knocks": 4733,
      "gins": 1192,
      "undercutsSuffered": 852,
      "pickedByOpponent": 18015,
      "discards": 66835
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-095",
      "counting": {
        "mode": "limited",
        "memoryEvents": 16
      },
      "parameters": {
        "futureWeight": 1,
        "pickupMargin": 0,
        "riskSet": 10,
        "riskRun": 4.8,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 3,
        "lateAfterTurns": 20,
        "lateStock": 8
      },
      "preferences": {
        "runBias": 0,
        "setBias": 0,
        "rankBias": 0.5,
        "pickupBias": 0,
        "uncertaintyWeight": 0,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 14,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 637,
      "losses": 603,
      "winRate": 0.5137096774193548,
      "averageScoreDifference": 2.931451612903226
    },
    "play": {
      "rounds": 9579,
      "openingOpportunities": 7357,
      "passes": 5108,
      "discardDrawOpportunities": 79770,
      "discardDraws": 17144,
      "stockDraws": 59454,
      "immediateStockDiscards": 22278,
      "knockOpportunities": 21553,
      "knocks": 5107,
      "gins": 1009,
      "undercutsSuffered": 1002,
      "pickedByOpponent": 18100,
      "discards": 76598
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-067",
      "counting": {
        "mode": "off"
      },
      "parameters": {
        "futureWeight": 2,
        "pickupMargin": 0,
        "riskSet": 0,
        "riskRun": 0,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 6,
        "lateAfterTurns": 5,
        "lateStock": 10
      },
      "preferences": {
        "runBias": 0,
        "setBias": 0,
        "rankBias": 0,
        "pickupBias": 0,
        "uncertaintyWeight": 0,
        "missAversion": 2
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 15,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 637,
      "losses": 603,
      "winRate": 0.5137096774193548,
      "averageScoreDifference": 1.4258064516129032
    },
    "play": {
      "rounds": 10253,
      "openingOpportunities": 7510,
      "passes": 4914,
      "discardDrawOpportunities": 68328,
      "discardDraws": 18278,
      "stockDraws": 46716,
      "immediateStockDiscards": 14407,
      "knockOpportunities": 8434,
      "knocks": 7656,
      "gins": 221,
      "undercutsSuffered": 1573,
      "pickedByOpponent": 13750,
      "discards": 64994
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-045",
      "counting": {
        "mode": "limited",
        "memoryEvents": 4
      },
      "parameters": {
        "futureWeight": 1,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 3,
        "lateAfterTurns": 20,
        "lateStock": 8
      },
      "preferences": {
        "runBias": 0,
        "setBias": 0,
        "rankBias": 0,
        "pickupBias": 0,
        "uncertaintyWeight": 0.8,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 16,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 612,
      "losses": 628,
      "winRate": 0.4935483870967742,
      "averageScoreDifference": -1.8879032258064516
    },
    "play": {
      "rounds": 10012,
      "openingOpportunities": 7714,
      "passes": 2461,
      "discardDrawOpportunities": 83099,
      "discardDraws": 31624,
      "stockDraws": 50038,
      "immediateStockDiscards": 21460,
      "knockOpportunities": 20844,
      "knocks": 5434,
      "gins": 874,
      "undercutsSuffered": 997,
      "pickedByOpponent": 17971,
      "discards": 81662
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-083",
      "counting": {
        "mode": "limited",
        "memoryEvents": 16
      },
      "parameters": {
        "futureWeight": 1,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 6,
        "lateAfterTurns": 5,
        "lateStock": 10
      },
      "preferences": {
        "runBias": 0,
        "setBias": 0,
        "rankBias": 0,
        "pickupBias": 0,
        "uncertaintyWeight": 0.8,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 17,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 606,
      "losses": 634,
      "winRate": 0.48870967741935484,
      "averageScoreDifference": -1.5580645161290323
    },
    "play": {
      "rounds": 10355,
      "openingOpportunities": 7779,
      "passes": 2518,
      "discardDrawOpportunities": 73935,
      "discardDraws": 30516,
      "stockDraws": 41826,
      "immediateStockDiscards": 14793,
      "knockOpportunities": 8198,
      "knocks": 7548,
      "gins": 169,
      "undercutsSuffered": 1552,
      "pickedByOpponent": 13061,
      "discards": 72342
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-142",
      "counting": {
        "mode": "limited",
        "memoryEvents": 2
      },
      "parameters": {
        "futureWeight": 3,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 3,
        "lateAfterTurns": 20,
        "lateStock": 8
      },
      "preferences": {
        "runBias": 0,
        "setBias": 4,
        "rankBias": -2,
        "pickupBias": 0.5,
        "uncertaintyWeight": 0,
        "missAversion": 2
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 18,
      "attempted": 1240,
      "completed": 1238,
      "stopped": 2,
      "wins": 604,
      "losses": 634,
      "winRate": 0.4878836833602585,
      "averageScoreDifference": -3.8336025848142166
    },
    "play": {
      "rounds": 9140,
      "openingOpportunities": 7039,
      "passes": 4154,
      "discardDrawOpportunities": 73339,
      "discardDraws": 19898,
      "stockDraws": 50916,
      "immediateStockDiscards": 21427,
      "knockOpportunities": 20402,
      "knocks": 4769,
      "gins": 1120,
      "undercutsSuffered": 879,
      "pickedByOpponent": 19123,
      "discards": 70814
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-167",
      "counting": {
        "mode": "limited",
        "memoryEvents": 4
      },
      "parameters": {
        "futureWeight": 2,
        "pickupMargin": 0,
        "riskSet": 5,
        "riskRun": 2.4,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": -2,
        "setBias": 1,
        "rankBias": 2,
        "pickupBias": -0.5,
        "uncertaintyWeight": -0.8,
        "missAversion": 1
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 19,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 591,
      "losses": 649,
      "winRate": 0.47661290322580646,
      "averageScoreDifference": -3.425
    },
    "play": {
      "rounds": 7401,
      "openingOpportunities": 6015,
      "passes": 5130,
      "discardDrawOpportunities": 67063,
      "discardDraws": 10055,
      "stockDraws": 53835,
      "immediateStockDiscards": 22872,
      "knockOpportunities": 20767,
      "knocks": 1875,
      "gins": 1791,
      "undercutsSuffered": 54,
      "pickedByOpponent": 19435,
      "discards": 63890
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-200",
      "counting": {
        "mode": "full"
      },
      "parameters": {
        "futureWeight": 2,
        "pickupMargin": 0,
        "riskSet": 1.25,
        "riskRun": 0.6,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 10,
        "lateAfterTurns": 0,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 4,
        "setBias": 0,
        "rankBias": -2,
        "pickupBias": 3,
        "uncertaintyWeight": 0.2,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 20,
      "attempted": 1240,
      "completed": 1236,
      "stopped": 4,
      "wins": 581,
      "losses": 655,
      "winRate": 0.47006472491909385,
      "averageScoreDifference": -5.644822006472492
    },
    "play": {
      "rounds": 9827,
      "openingOpportunities": 7299,
      "passes": 3115,
      "discardDrawOpportunities": 66084,
      "discardDraws": 24556,
      "stockDraws": 39558,
      "immediateStockDiscards": 13742,
      "knockOpportunities": 7059,
      "knocks": 7041,
      "gins": 216,
      "undercutsSuffered": 1462,
      "pickedByOpponent": 13973,
      "discards": 64114
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-189",
      "counting": {
        "mode": "off"
      },
      "parameters": {
        "futureWeight": 0,
        "pickupMargin": 0,
        "riskSet": 0,
        "riskRun": 0,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": -2,
        "setBias": -1,
        "rankBias": 0,
        "pickupBias": 0.5,
        "uncertaintyWeight": -0.2,
        "missAversion": 1
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 21,
      "attempted": 1240,
      "completed": 1237,
      "stopped": 3,
      "wins": 579,
      "losses": 658,
      "winRate": 0.46806790622473726,
      "averageScoreDifference": -4.204527081649151
    },
    "play": {
      "rounds": 8288,
      "openingOpportunities": 6864,
      "passes": 4771,
      "discardDrawOpportunities": 81566,
      "discardDraws": 16528,
      "stockDraws": 62402,
      "immediateStockDiscards": 27053,
      "knockOpportunities": 22894,
      "knocks": 1737,
      "gins": 1565,
      "undercutsSuffered": 114,
      "pickedByOpponent": 17656,
      "discards": 78930
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-202",
      "counting": {
        "mode": "limited",
        "memoryEvents": 2
      },
      "parameters": {
        "futureWeight": 0.5,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 10,
        "lateAfterTurns": 0,
        "lateStock": 2
      },
      "preferences": {
        "runBias": -2,
        "setBias": 0,
        "rankBias": -1,
        "pickupBias": 0,
        "uncertaintyWeight": 0.2,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 22,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 560,
      "losses": 680,
      "winRate": 0.45161290322580644,
      "averageScoreDifference": -8.723387096774193
    },
    "play": {
      "rounds": 10307,
      "openingOpportunities": 7690,
      "passes": 4428,
      "discardDrawOpportunities": 73065,
      "discardDraws": 18493,
      "stockDraws": 51749,
      "immediateStockDiscards": 18109,
      "knockOpportunities": 7346,
      "knocks": 7346,
      "gins": 151,
      "undercutsSuffered": 1661,
      "pickedByOpponent": 12265,
      "discards": 70242
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-234",
      "counting": {
        "mode": "limited",
        "memoryEvents": 8
      },
      "parameters": {
        "futureWeight": 0,
        "pickupMargin": 0,
        "riskSet": 0,
        "riskRun": 0,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 6,
        "lateAfterTurns": 5,
        "lateStock": 10
      },
      "preferences": {
        "runBias": 0,
        "setBias": 4,
        "rankBias": 2,
        "pickupBias": 0,
        "uncertaintyWeight": 0,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 23,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 557,
      "losses": 683,
      "winRate": 0.4491935483870968,
      "averageScoreDifference": -9.005645161290323
    },
    "play": {
      "rounds": 9655,
      "openingOpportunities": 7163,
      "passes": 5247,
      "discardDrawOpportunities": 65359,
      "discardDraws": 14951,
      "stockDraws": 46837,
      "immediateStockDiscards": 17513,
      "knockOpportunities": 7500,
      "knocks": 6791,
      "gins": 315,
      "undercutsSuffered": 1288,
      "pickedByOpponent": 15054,
      "discards": 61788
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-218",
      "counting": {
        "mode": "full"
      },
      "parameters": {
        "futureWeight": 0.5,
        "pickupMargin": 0,
        "riskSet": 10,
        "riskRun": 4.8,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 6,
        "lateAfterTurns": 5,
        "lateStock": 10
      },
      "preferences": {
        "runBias": 1,
        "setBias": 0,
        "rankBias": 2,
        "pickupBias": 1.5,
        "uncertaintyWeight": 0,
        "missAversion": 1
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 24,
      "attempted": 1240,
      "completed": 1223,
      "stopped": 17,
      "wins": 543,
      "losses": 680,
      "winRate": 0.4439901880621423,
      "averageScoreDifference": -10.40147179067866
    },
    "play": {
      "rounds": 9766,
      "openingOpportunities": 7409,
      "passes": 4557,
      "discardDrawOpportunities": 69732,
      "discardDraws": 20249,
      "stockDraws": 46475,
      "immediateStockDiscards": 14492,
      "knockOpportunities": 7964,
      "knocks": 6751,
      "gins": 196,
      "undercutsSuffered": 1513,
      "pickedByOpponent": 14331,
      "discards": 66724
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-188",
      "counting": {
        "mode": "full"
      },
      "parameters": {
        "futureWeight": 3,
        "pickupMargin": 0,
        "riskSet": 1.25,
        "riskRun": 0.6,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 0,
        "lateAfterTurns": 10000,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 0,
        "setBias": -1,
        "rankBias": 1,
        "pickupBias": 0.5,
        "uncertaintyWeight": 0.4,
        "missAversion": 1
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 25,
      "attempted": 1240,
      "completed": 1201,
      "stopped": 39,
      "wins": 529,
      "losses": 672,
      "winRate": 0.440466278101582,
      "averageScoreDifference": -8.869275603663613
    },
    "play": {
      "rounds": 7266,
      "openingOpportunities": 6021,
      "passes": 2533,
      "discardDrawOpportunities": 68368,
      "discardDraws": 27460,
      "stockDraws": 39682,
      "immediateStockDiscards": 15649,
      "knockOpportunities": 21132,
      "knocks": 1702,
      "gins": 1675,
      "undercutsSuffered": 17,
      "pickedByOpponent": 20802,
      "discards": 67142
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-175",
      "counting": {
        "mode": "limited",
        "memoryEvents": 16
      },
      "parameters": {
        "futureWeight": 1,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 3,
        "lateAfterTurns": 20,
        "lateStock": 8
      },
      "preferences": {
        "runBias": -2,
        "setBias": 4,
        "rankBias": -0.5,
        "pickupBias": -3,
        "uncertaintyWeight": 0,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 26,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 545,
      "losses": 695,
      "winRate": 0.43951612903225806,
      "averageScoreDifference": -12.707258064516129
    },
    "play": {
      "rounds": 9259,
      "openingOpportunities": 7177,
      "passes": 5648,
      "discardDrawOpportunities": 76413,
      "discardDraws": 13382,
      "stockDraws": 59482,
      "immediateStockDiscards": 24523,
      "knockOpportunities": 19531,
      "knocks": 4640,
      "gins": 990,
      "undercutsSuffered": 953,
      "pickedByOpponent": 18248,
      "discards": 72864
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-253",
      "counting": {
        "mode": "limited",
        "memoryEvents": 16
      },
      "parameters": {
        "futureWeight": 1,
        "pickupMargin": 0,
        "riskSet": 10,
        "riskRun": 4.8,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 10,
        "lateAfterTurns": 0,
        "lateStock": 2
      },
      "preferences": {
        "runBias": 0,
        "setBias": 4,
        "rankBias": 0,
        "pickupBias": 0,
        "uncertaintyWeight": 0.8,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 27,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 544,
      "losses": 696,
      "winRate": 0.43870967741935485,
      "averageScoreDifference": -7.913709677419355
    },
    "play": {
      "rounds": 9498,
      "openingOpportunities": 7080,
      "passes": 1976,
      "discardDrawOpportunities": 65552,
      "discardDraws": 27266,
      "stockDraws": 37015,
      "immediateStockDiscards": 13482,
      "knockOpportunities": 6790,
      "knocks": 6688,
      "gins": 234,
      "undercutsSuffered": 1336,
      "pickedByOpponent": 15409,
      "discards": 64281
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-053",
      "counting": {
        "mode": "limited",
        "memoryEvents": 16
      },
      "parameters": {
        "futureWeight": 3,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 6,
        "lateAfterTurns": 5,
        "lateStock": 10
      },
      "preferences": {
        "runBias": 2,
        "setBias": 0,
        "rankBias": 0,
        "pickupBias": 0,
        "uncertaintyWeight": 0,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 28,
      "attempted": 1240,
      "completed": 1238,
      "stopped": 2,
      "wins": 531,
      "losses": 707,
      "winRate": 0.4289176090468498,
      "averageScoreDifference": -11.235056542810986
    },
    "play": {
      "rounds": 9477,
      "openingOpportunities": 7001,
      "passes": 4830,
      "discardDrawOpportunities": 62928,
      "discardDraws": 15113,
      "stockDraws": 44601,
      "immediateStockDiscards": 13755,
      "knockOpportunities": 7780,
      "knocks": 6786,
      "gins": 273,
      "undercutsSuffered": 1510,
      "pickedByOpponent": 15531,
      "discards": 59714
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-230",
      "counting": {
        "mode": "full"
      },
      "parameters": {
        "futureWeight": 3,
        "pickupMargin": 0,
        "riskSet": 2.5,
        "riskRun": 1.2,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 10,
        "lateAfterTurns": 0,
        "lateStock": 2
      },
      "preferences": {
        "runBias": -2,
        "setBias": 0,
        "rankBias": -2,
        "pickupBias": 0,
        "uncertaintyWeight": 0,
        "missAversion": 0
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 29,
      "attempted": 1240,
      "completed": 1238,
      "stopped": 2,
      "wins": 497,
      "losses": 741,
      "winRate": 0.401453957996769,
      "averageScoreDifference": -15.411954765751211
    },
    "play": {
      "rounds": 9641,
      "openingOpportunities": 7214,
      "passes": 4496,
      "discardDrawOpportunities": 65921,
      "discardDraws": 16103,
      "stockDraws": 46891,
      "immediateStockDiscards": 15151,
      "knockOpportunities": 6867,
      "knocks": 6840,
      "gins": 114,
      "undercutsSuffered": 1572,
      "pickedByOpponent": 14116,
      "discards": 62994
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-211",
      "counting": {
        "mode": "limited",
        "memoryEvents": 16
      },
      "parameters": {
        "futureWeight": 3,
        "pickupMargin": 0,
        "riskSet": 5,
        "riskRun": 2.4,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 3,
        "lateAfterTurns": 20,
        "lateStock": 8
      },
      "preferences": {
        "runBias": 4,
        "setBias": 1,
        "rankBias": 2,
        "pickupBias": 0.5,
        "uncertaintyWeight": 0,
        "missAversion": 8
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 30,
      "attempted": 1240,
      "completed": 1229,
      "stopped": 11,
      "wins": 472,
      "losses": 757,
      "winRate": 0.3840520748576078,
      "averageScoreDifference": -19.374288039056143
    },
    "play": {
      "rounds": 7632,
      "openingOpportunities": 6022,
      "passes": 3434,
      "discardDrawOpportunities": 62028,
      "discardDraws": 21641,
      "stockDraws": 38378,
      "immediateStockDiscards": 13933,
      "knockOpportunities": 14064,
      "knocks": 3704,
      "gins": 1324,
      "undercutsSuffered": 753,
      "pickedByOpponent": 21096,
      "discards": 60019
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-134",
      "counting": {
        "mode": "full"
      },
      "parameters": {
        "futureWeight": 0.5,
        "pickupMargin": 0,
        "riskSet": 5,
        "riskRun": 2.4,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 10,
        "lateAfterTurns": 0,
        "lateStock": 2
      },
      "preferences": {
        "runBias": -2,
        "setBias": 0,
        "rankBias": 2,
        "pickupBias": -3,
        "uncertaintyWeight": 0.2,
        "missAversion": 1
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 31,
      "attempted": 1240,
      "completed": 1240,
      "stopped": 0,
      "wins": 392,
      "losses": 848,
      "winRate": 0.3161290322580645,
      "averageScoreDifference": -30.831451612903226
    },
    "play": {
      "rounds": 9733,
      "openingOpportunities": 7322,
      "passes": 5906,
      "discardDrawOpportunities": 74743,
      "discardDraws": 11360,
      "stockDraws": 59488,
      "immediateStockDiscards": 20033,
      "knockOpportunities": 6339,
      "knocks": 6311,
      "gins": 140,
      "undercutsSuffered": 1484,
      "pickedByOpponent": 14627,
      "discards": 70848
    }
  },
  {
    "definition": {
      "family": "preference",
      "id": "candidate-144",
      "counting": {
        "mode": "limited",
        "memoryEvents": 8
      },
      "parameters": {
        "futureWeight": 1,
        "pickupMargin": 0,
        "riskSet": 0,
        "riskRun": 0,
        "jitter": 0.15,
        "ginReward": 60,
        "lowDeadwoodReward": 12,
        "knockableReward": 7,
        "earlyKnockLimit": 6,
        "lateAfterTurns": 5,
        "lateStock": 10
      },
      "preferences": {
        "runBias": 4,
        "setBias": 0,
        "rankBias": 0.5,
        "pickupBias": 1.5,
        "uncertaintyWeight": 0.8,
        "missAversion": 2
      }
    },
    "policyVersion": "preferences.2",
    "standing": {
      "rank": 32,
      "attempted": 1240,
      "completed": 1229,
      "stopped": 11,
      "wins": 376,
      "losses": 853,
      "winRate": 0.305939788445891,
      "averageScoreDifference": -31.45240032546786
    },
    "play": {
      "rounds": 9243,
      "openingOpportunities": 7036,
      "passes": 1593,
      "discardDrawOpportunities": 68429,
      "discardDraws": 37016,
      "stockDraws": 30466,
      "immediateStockDiscards": 11450,
      "knockOpportunities": 6689,
      "knocks": 6174,
      "gins": 248,
      "undercutsSuffered": 1424,
      "pickedByOpponent": 14831,
      "discards": 67482
    }
  }
]);
