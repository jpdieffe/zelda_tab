-- The browser gives every local seat a dedicated Super key. Read it before
-- OpenLF2 samples the usual seven actions, including taps between samples.
local C = require("base/game/constants")
local roster = require("family/roster")
local paths = require("family/paths")
local copy = require("family/copy")
local deep = require("family/deep")
local sounds = require("base/game/sounds")
local special = {69, 79, 51} -- E, remote O, remote 3
local mirror = {87, 80, 50} -- W, remote P, remote 2
local defend = {68, 73, 48}
local attack = {65, 89, 55}
local arrows = {{38,40,37,39},{84,71,70,72},{56,53,52,54}}
local function pressed(held, code)
    if held.keys[code] then return true end
    for _, key in ipairs(held.presses or {}) do if key == code then return true end end
    return false
end

local function feedback(s, text, ticks)
    s.label, s.labelTime = text, ticks
end

local function cast(m, index, p, s, kit, choice, direction)
    local move = kit[choice]
    s.pending = nil
    if s.cool > 0 then return end
    local cost = paths.cost[choice]
    if p.mp < cost and m.running then
        feedback(s, "Hold Defend for MP", 30)
        return
    end
    if m.running then p.mp, p.mp_spent = p.mp - cost, p.mp_spent + cost end
    local dir = direction or (1 - p.facing * 2)
    p.facing = dir == 1 and 0 or 1
    local force = choice == 5 and (0.7 + 0.6 * math.min(s.charge / paths.full, 1)) or 1
    local c = paths.create(m, p, index, kit, move, choice, dir, force)
    m.casts[#m.casts+1] = c
    s.cool, s.pose, s.charge, s.mana = choice == 5 and 14 or 18, c, 0, 0
    feedback(s, move.title, 35)
    sounds.effect(m, p.x_int, move.trait == "ice" and 14 or move.trait == "burn" and 16 or 13)
    -- An E combination must not also complete an unfinished native command.
    for j in ipairs(p.sequences) do p.sequences[j] = C.combo_states.idle end
end

local function input(m, held, index, p)
    local seat = index+1
    local s = p.power
    local kit = roster[p.record.id]
    if not kit then return end
    if not s or s.kit ~= kit then
        s = {cool=0, kit=kit, charge=0, mana=0, labelTime=0}
        p.power = s
    end
    deep.tick(p)
    s.cool = math.max(0, s.cool-1)
    s.labelTime = math.max(0, s.labelTime-1)
    local buttons = held[index] or ""
    local e = pressed(held, special[seat])
    local a = buttons:find("c",1,true) ~= nil or pressed(held,attack[seat])
    local guard = buttons:find("f",1,true) ~= nil
    local newE, newA = e and not s.e, a and not s.a
    s.e, s.a = e, a
    if not a then s.consumed = false end
    if s.consumed then held[index] = buttons:gsub("c","") end
    local st = p.record.frame(p.frame).state
    local ready = p.hp > 0 and p.blink >= 0 and (st <= 5 or st == C.frame_states.defending)
                  and p.weapon ~= C.record_kinds.heavy_item and p.hit_lag >= 0
    local dir=buttons:find("l",1,true) and -1 or buttons:find("r",1,true) and 1 or 1-p.facing*2
    if copy.input(m,p,pressed(held,mirror[seat]),guard or pressed(held,defend[seat]),ready,dir) then return end
    if not ready then
        s.pending, s.charge, s.mana, s.pose = nil, 0, 0, nil
        return
    end
    if deep.locked(p) then
        held[index]=""
        return
    end
    if newE and s.cool == 0 then
        s.pending = {age=0}
        s.charge = 0
    end
    local combo = s.pending
    if combo then
        combo.age = combo.age+1
        local keys = arrows[seat]
        local function down(i) return pressed(held,keys[i]) end
        local dir = down(1) and 3 or down(2) and 4 or (down(3) or down(4)) and 2
        if dir then
            combo.choice = dir
            if dir == 2 then combo.dir = down(3) and -1 or 1 end
        end
        held[index] = buttons:gsub("[udlrc]","")
        if newA then
            s.consumed = true
            cast(m,index,p,s,kit,combo.choice or 1,combo.dir)
        elseif combo.age >= (combo.choice and 22 or 11) then
            cast(m,index,p,s,kit,1,combo.dir)
        end
    elseif a and not guard and not s.consumed then
        -- The initial press is still a normal attack. Only a deliberate hold
        -- arms a second strike, which fires once on release.
        s.charge = math.min(paths.full,s.charge+1)
        if s.charge == paths.ready then sounds.effect(m,p.x_int,8) end
    else
        if s.charge >= paths.ready and not guard then cast(m,index,p,s,kit,5) end
        s.charge = 0
    end
    if guard and not a and not combo and (st == C.frame_states.defending or st <= 1)
            and p.y_int == 0 and p.mp < C.points.full then
        s.mana = s.mana+1
        if s.mana >= paths.focus then
            p.mp = math.min(C.points.full,p.mp+5)
            if p.mp == C.points.full then feedback(s,"Full MP",20) end
        end
    else s.mana = 0 end
end

return function(match)
    local step = match.step
    function match.step(m, held)
        -- Network replays have only the original seven recorded keys.
        if m.replay or m.random_game or held.network then return step(m,held) end
        local paused = m.paused
        if m.input_phase == 1 then paused = m.pause_request end
        if not paused and m.round_counter == 0 then
            m.casts = m.casts or {}
            for i=0,2 do
                local p = m.items[i]
                if p and p.human then input(m,held,i,p) end
            end
            copy.resolve(m)
            deep.prepare(m)
            paths.step(m)
        elseif not paused then m.casts, m.strikes, m.flashes = {}, {}, {} end
        local result = step(m,held)
        for i=0,2 do
            local p = m.items[i]
            if p and p.power then p.mp = math.min(C.points.full,p.mp) end
        end
        return result
    end
    return match
end
