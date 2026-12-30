# sim-54: manager-model simulation (design round, file 54)

Not game code. Models stations on top of the real engine (branch claude/awesome-hawking-rwwv8y, checkout at /home/user/fci-201).

    EXPO_PUBLIC_FCI_FLAGS=economy.wageCurveV2 node runm.cjs sweep.ts /tmp/sweep.cjs      # model variants
    EXPO_PUBLIC_FCI_FLAGS=economy.wageCurveV2 node runp.cjs flows.ts /tmp/flows.cjs      # money flows today

Paths inside the scripts point at /home/user/fci-201; adjust if checked out elsewhere.
