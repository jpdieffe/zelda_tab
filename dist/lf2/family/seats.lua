-- Configure the three local keyboard seats in the standard OpenLF2 player.
return function(flow)
    local controls = require("base/ui/controls")
    local create = flow.create
    function flow.create(options)
        local state = create(options)
        local config = controls.current()
        config.names = {"Dad", "JJ", "Michelle", "4"}
        -- Up, down, left, right, attack, jump, defend (Windows virtual keys).
        local keys = {
            {38, 40, 37, 39, 65, 83, 68}, -- Dad: arrows, A, S, D
            {84, 71, 70, 72, 89, 85, 73},
            {56, 53, 52, 54, 55, 57, 48},
            {0, 0, 0, 0, 0, 0, 0}
        }
        for seat, codes in ipairs(keys) do
            config.sets[seat].device = 0
            config.sets[seat].keys = codes
        end
        -- Start at the mode picker with co-op Stage Mode highlighted.
        state.active = "title"
        state.title.selection = 1
        return state
    end
    -- In co-op, leave the final menu on Fight instead of rerolling the team.
    local constants = require("base/game/constants")
    local update = flow.update
    function flow.update(state, ...)
        local before = state.characters and state.characters.menu
        local result = update(state, ...)
        local select = state.characters
        if state.active == "characters" and select.mode == constants.modes.stage
                and before ~= select.menu and select.menu == constants.character_menus.options then
            select.options.row = constants.match_option_rows.start
        end
        return result
    end
    return flow
end
