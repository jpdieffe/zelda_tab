-- Deep's sword mechanics. Times are match ticks (30 Hz), frozen on pause.
local C = require("base/game/constants")
local sounds = require("base/game/sounds")
local deep = {duration=60*30}
local lock = {forge=17, thrust=15, quake=16, armory=27}
local reach = {30,30,30,30,86,244,467,672,672,672,672,470,159,30,30}

function deep.owns(c)
    return lock[c.kind]~=nil
end

function deep.locked(p)
    local c=p.power and p.power.pose
    return c and deep.owns(c) and c.age<lock[c.kind]
end

function deep.tick(p)
    local s=p.power
    if s.steel then
        if s.steel<=1 or p.hp<=0 or p.record.id~=C.fighter_ids.deep then s.steel=nil
        else s.steel=s.steel-1 end
    end
end

-- Keep input, collision and rendering on the same pose and facing.
function deep.prepare(m)
    for i=0,2 do
        local p=m.items[i]
        if p and deep.locked(p) then
            local c=p.power.pose
            p.facing=c.dir==1 and C.facings.right or C.facings.left
            p.vx,p.vz=0,0
            if c.kind=="quake" and p.y_int<0 then p.vy=math.max(16,p.vy) end
        end
    end
end

local function plunge(m,c,node,t)
    if t==9 then
        c.x,c.z=c.p.x_int+c.dir*5,c.p.z_int
        sounds.effect(m,c.x,2)
        sounds.effect(m,c.x,17)
        for side=-1,1,2 do
            local n=node(c,c.x+side*94,c.z,35,"quake",94,78,-11,side)
            n.push=19
        end
        -- The shock wave throws allies clear without team damage.
        for i=0,C.item_slots-1 do
            local p=m.items[i]
            if p and p~=c.p and p.record.kind==C.record_kinds.character and p.team==c.team
                    and p.hp>0 and math.abs(p.x_int-c.x)<=188 and math.abs(p.z_int-c.z)<78
                    and p.y_int>=-65 then
                p.hit_count=p.hit_count+1
                p.impulse_x=p.x_int<c.x and -14 or 14
                p.impulse_z=(p.z_int-c.z)*.08
                p.impulse_y=-6
            end
        end
    end
    return t<28
end

local function armory(m,c,node,t)
    -- Three staggered ranks erupt from the ground outwards. Their tips
    -- accelerate upward and clip at the ground while emerging.
    for i=0,26 do
        local column=i%9-4
        local rank=math.floor(i/9)
        local age=t-8-math.abs(column)*2-rank*5
        if age>=-4 and age<=26 then
            local x=c.x+column*69+(rank-1)*22
            local z=c.z+(rank-1)*34+((i*11)%17-8)
            local h=age>=0 and math.floor(age*8+age*age*.57) or 0
            local n=node(c,x,z,h-19,"sword",h>=18 and 16 or nil,27,-15)
            n.age,n.height=age,h
        end
    end
    if t==8 or t==13 or t==18 then sounds.effect(m,c.x,13) end
    return t<52
end

function deep.animate(m,c,node)
    local t,p=c.age,c.p
    c.nodes,c.phase={},1
    if p.record.id~=C.fighter_ids.deep then return false end
    if c.kind=="forge" then
        if t==16 then
            p.power.steel=deep.duration
            p.power.labelTime=0
            sounds.effect(m,p.x_int,8)
        end
        return t<=16
    elseif c.kind=="thrust" then
        c.length=reach[t+1]
        if not c.length then return false end
        if t>=4 and t<=12 then
            local n=node(c,p.x_int+c.dir*(24+c.length/2),p.z_int,36-p.y_int,
                         "thrust",c.length/2,29,-6)
            n.half=9
        end
        if t==4 or t==11 then sounds.effect(m,p.x_int,13) end
        return true
    elseif c.kind=="quake" then return plunge(m,c,node,t)
    elseif c.kind=="armory" then return armory(m,c,node,t) end
end

local function clone(source)
    local result={}
    for k,v in pairs(source) do result[k]=v end
    return result
end

-- Extend only active normal sword strikes. These are the stock standing,
-- finishing, jumping, running and dashing swings. Preserve their hit timing,
-- recovery, block rules and per-target rests. Never edit the shared record.
local reachByFrame={[61]=108,[62]=114,[66]=109,[67]=111,[71]=115,[72]=118,
                    [81]=105,[86]=111,[87]=118,[91]=111}
local function empowered(record)
    local sword=clone(record)
    sword.frames=clone(record.frames)
    for id,tip in pairs(reachByFrame) do
        local base=record.frames[id]
        if base then
            local frame=clone(base)
            frame.interactions={}
            for j,area in ipairs(base.interactions) do
                local hit=clone(area)
                if hit.kind==C.attack_kinds.plain then
                    hit.width=frame.center_x+tip-hit.x
                    hit.injury=hit.injury*2
                    hit.zwidth=math.max(24,hit.zwidth)
                end
                frame.interactions[j]=hit
            end
            frame.interaction_bounds=clone(base.interaction_bounds)
            frame.interaction_bounds.width=frame.center_x+tip-frame.interaction_bounds.x
            sword.frames[id]=frame
        end
    end
    function sword.frame(id) return sword.frames[id] or record.frame(id) end
    return sword
end

-- Scope the enhanced record to detection and damage resolution. A second
-- Deep, a Mirror Ball hit, or a later match must see the original record.
function deep.arm(m)
    for slot=0,2 do
        local p=m.items[slot]
        if p and p.power and p.power.steel and p.record.id==C.fighter_ids.deep and reachByFrame[p.frame] then
            local s=p.power
            if s.source~=p.record then s.source,s.weapon=p.record,empowered(p.record) end
            p.record=s.weapon
        end
    end
end

function deep.disarm(p)
    if p and p.power and p.record==p.power.weapon then p.record=p.power.source end
end
return deep
