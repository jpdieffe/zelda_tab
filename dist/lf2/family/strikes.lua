-- Use OpenLF2's collision pass and hit resolver, so damage, blocks, armour,
-- hit reactions, sounds, knockback, stats and KOs follow the match rules.
local C = require("base/game/constants")
local item = require("base/game/item")
local paths = require("family/paths")
local deep = require("family/deep")
local function volume(n)
    local c=n.cast
    local trait=c.trait
    local amount=c.power
    if n.multi then amount=math.floor(amount*.39) end
    if trait=="echo" and n.phase>=2 then amount=math.floor(amount*.57) end
    if trait=="fusion" then trait=n.alt and "burn" or "ice" end
    local effect=({ice=C.effects.freeze, burn=C.effects.burn, cut=C.effects.sharp_hit})[trait]
    local tall=n.art=="pillar" or n.art=="core"
    local half=n.half or (tall and 85 or n.art=="beam" and 23 or math.min(45,n.r))
    local itr={kind=C.attack_kinds.plain, effect=effect or C.effects.plain_hit,
        x=-n.r,y=-half,width=n.r*2,height=half*2,zwidth=n.depth,
        injury=amount,dvx=n.push or (trait=="rush" and 18 or trait=="bind" and 0 or n.multi and 2 or 8),
        dvy=trait=="shock" and -14 or n.lift or -6, fall=(n.multi or trait=="bind") and 28 or 80,
        bdefend=trait=="break" and 100 or trait=="pierce" and 65 or 36,arest=0,vrest=1}
    local f={state=C.frame_states.attacking,center_x=0,center_y=0,interactions={itr},
        interaction_bounds=itr,bodies={},cpoint=item.empty_frame.cpoint}
    local projectile=item.create(item.record({id=990,kind=C.record_kinds.ball},{frames={[0]=f},weapon={}}))
    projectile.team,projectile.owner,projectile.facing=c.team,c.owner,n.dir==1 and 0 or 1
    projectile.x_int,projectile.y_int,projectile.z_int=math.floor(n.x),-math.floor(n.h),math.floor(n.z)
    return projectile
end

local function resolve(combat,m,slot,n)
    local proxy,c=m.items[slot],n.cast
    local count=0
    for i=1,proxy.hit_list_count do
        local index=proxy.hit_list[i]
        local v=m.items[index]
        if v and v.hp>0 and v.record.kind==C.record_kinds.character and v.team~=c.team
                and v~=c.p and v.record.id~=C.record_ids.criminal then
            -- Sibling sprites share a hit ledger. A target can be struck once
            -- by a wave, or once per deliberately staggered volley.
            c.hit[v]=c.hit[v] or {}
            if not c.hit[v][n.phase] then
                c.hit[v][n.phase]=true
                count=count+1
                proxy.hit_list[count],proxy.hit_list_itr[count]=index,1
            end
        end
    end
    proxy.hit_list_count=count
    if count==0 then return end
    combat.apply(m,slot)
    for i=1,count do
        local v=m.items[proxy.hit_list[i]]
        v.pair_rest[slot]=nil
        local art=({shock="thunder",bind="bind",cut="slash",ice="pillar",pull="gale"})[c.trait]
        paths.flash(m,v,c,art or "impact")
        if c.kind=="quake" then
            -- A body overlapping the center can intersect either half.
            v.impulse_x=v.x_int<c.x and -n.push or n.push
            v.impulse_z=(v.z_int-c.z)*.09
        elseif c.trait=="drain" then
            local leech=math.min(22,math.max(0,v.mp))
            v.mp=v.mp-leech
            c.p.mp=math.min(C.points.full,c.p.mp+leech)
        elseif c.trait=="bind" then
            v.impulse_x,v.impulse_z,v.vx,v.vz=0,0,0,0
            v.hit_lag=-10
        end
    end
end

return function(combat)
    local detect,apply=combat.detect,combat.apply
    function combat.apply(m,slot)
        local p=m.items[slot]
        apply(m,slot)
        deep.disarm(p)
    end
    function combat.detect(m)
        deep.arm(m)
        if not m.strikes or #m.strikes==0 then return detect(m) end
        -- These temporary hit volumes exist only during detection. They have
        -- no body, never displace real items, and do not enter saves or AI.
        local slots,slot={},C.item_slots
        for i,n in ipairs(m.strikes) do
            repeat slot=slot-1 until slot<50 or not m.items[slot]
            if slot<50 then break end
            slots[i]=slot
            m.items[slot]=volume(n)
        end
        detect(m)
        for i,id in ipairs(slots) do
            resolve(combat,m,id,m.strikes[i])
            m.items[id]=nil
        end
    end
    return combat
end
