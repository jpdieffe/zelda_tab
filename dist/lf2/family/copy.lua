-- Mirror ball is a non-damaging projectile. It tests actual fighter bodies
-- independently of attack collisions, which normally filter out allies.
local C = require("base/game/constants")
local roster = require("family/roster")
local paths = require("family/paths")
local sounds = require("base/game/sounds")
local copy = {}
local range, speed, radius = 150, 12, 13

local function contact(m,p,orb)
    local first, distance
    for i=0,C.item_slots-1 do
        local v=m.items[i]
        if v and v~=p and v.hp>0 and v.blink>=0 and v.record.kind==C.record_kinds.character
                and roster[v.record.id] and math.abs(v.z_int-orb.z)<=26
                and (v.x_int-orb.origin)*orb.dir>=0 then
            local f=v.record.frame(v.frame)
            for _,body in ipairs(f.bodies) do
                local top=v.y_int+body.y-f.center_y
                local left=v.facing==C.facings.right and v.x_int+body.x-f.center_x
                    or v.x_int+f.center_x-body.x-body.width
                -- Measure the near edge along the direction of travel. This
                -- picks the first body even when two overlap in one tick.
                local near=orb.dir==1 and left-orb.origin or orb.origin-left-body.width
                if near<=orb.travel+radius and near+body.width>=orb.travel-speed-radius
                        and top<=orb.y+radius and top+body.height>=orb.y-radius
                        and (not distance or near<distance) then
                    first,distance=v,near
                end
            end
        end
    end
    return first
end

local function form(p)
    return {record=p.record, offset=p.pic_offset, transform=p.transform, learned=p.transformed_to}
end

local function change(m,p,nextForm)
    local s=p.power
    local restore=nextForm==p.originalForm
    if not restore and not p.originalForm then p.originalForm=form(p) end
    if restore then p.originalForm=nil end
    -- Keep the player's own item, seat, team, health, mana and equipment.
    -- Do not inherit a target's private transformation or fusion state.
    p.record,p.pic_offset=nextForm.record,nextForm.offset
    p.transform,p.transformed_to=nextForm.transform,nextForm.learned
    p.frame=p.y_int<0 and C.character_frames.jump+2 or C.character_frames.standing
    p.previous_frame,p.state_frame,p.wait_counter=p.frame,p.frame,0
    p.attack_press,p.jump_press,p.defend_press,p.dash_counter=0,0,0,0
    for i in ipairs(p.sequences) do p.sequences[i]=C.combo_states.idle end
    s.kit=roster[p.record.id]
    s.pending,s.charge,s.mana,s.pose=nil,0,0,nil
    s.steel,s.source,s.weapon=nil,nil,nil
    s.label,s.labelTime=(restore and "Back to " or "Copied ")..s.kit.name,38
    paths.flash(m,p,s,"seal")
    sounds.effect(m,p.x_int,8)
end

function copy.input(m,p,down,guard,ready,dir)
    local fresh=down and not p.copyHeld
    p.copyHeld=down
    if fresh and guard then
        p.orb=nil
        p.nextForm=p.originalForm
    elseif fresh and ready and not p.orb then
        local s=p.power
        p.orb={origin=p.x_int,travel=0,dir=dir,z=p.z_int,y=p.y_int-37,age=0,kind="copy"}
        p.facing=dir==1 and C.facings.right or C.facings.left
        s.pending,s.charge,s.mana,s.pose=nil,0,0,p.orb
        s.label,s.labelTime="Mirror Ball",18
        sounds.effect(m,p.x_int,13)
    end
    local orb=p.orb
    if p.hp<=0 then p.orb,p.nextForm=nil,nil;return false end
    if orb then
        orb.travel=math.min(range,orb.travel+speed)
        orb.age=orb.age+1
        local target=contact(m,p,orb)
        if target then
            p.nextForm={record=target.record,offset=target.pic_offset,transform=-1,learned=-1}
            paths.flash(m,target,p.power,"spark")
        end
        if target or orb.travel>=range then p.orb=nil end
    end
    -- Wait out a grab or knockdown instead of replacing its reaction frame.
    p.applyForm=p.nextForm and ready
    return fresh or p.applyForm
end

-- Resolve after all players' shots have sampled this tick's forms. Two
-- fighters shooting each other at once can therefore exchange appearances.
function copy.resolve(m)
    for i=0,2 do
        local p=m.items[i]
        if p and p.power then
            if p.applyForm then
                change(m,p,p.nextForm)
                p.applyForm,p.nextForm=nil,nil
            end
            if p.originalForm then
                -- A copied fire/ice form must not absorb another player's
                -- seat. Let a real fusion split on its usual timer.
                if p.twin==C.fusion_states.merged then
                    if p.merge_timer<=1 then change(m,p,p.originalForm) end
                elseif p.record.id==C.fighter_ids.firen or p.record.id==C.fighter_ids.freeze then
                    p.merge_timer=math.max(p.merge_timer,2)
                end
            end
        end
    end
end
return copy
