-- Sword poses use the glove as the pivot in the original 79px cells.
-- x, y, clockwise degrees, optional crop where the stock blade starts.
local deep=require("family/deep")
local pictures=require("base/game/object_data")
local art=require("family/atlas")
local floor,abs=math.floor,math.abs
local sheet="mods/family/swords.bmp"
local steel={}
local grip={
    [0]={53,55,-10,53},[1]={52,54,-10,52},[2]={51,53,-10,51},[3]={51,53,-10,51},
    [5]={39,55,-10,40},[6]={43,54,-10,44},[7]={42,54,-10,43},[8]={39,54,-10,40},
    [9]={40,32,-150,"behind"},[10]={40,32,-150,"behind"},[11]={40,32,-150,"behind"},
    [60]={31,51,-140},[61]={48,43,20,48},[62]={48,43,0,48},[65]={36,19,-150,"behind"},
    [66]={48,43,-20,48},[67]={48,43,10,48},[70]={29,14,-160},
    [71]={46,55,-20,46},[72]={43,74,0,43},[73]={38,66,-10,39},
    [80]={60,35,-70,60},[81]={34,55,20,42},[82]={37,52,50},
    [90]={35,18,170},[91]={40,47,10,43},[92]={43,52,60},
    [110]={31,41,30},[111]={32,41,30},
    [210]={51,61,-30,51},[211]={50,64,-40,50},[212]={53,27,-120,"behind"},
    [213]={32,49,170,"back"},[214]={45,47,-30,46},[216]={30,37,180},
    [217]={45,47,-40,46},[218]={57,56,-40,57},[276]={34,57,90,"plant"}
}
for i=85,88 do grip[i]=grip[i-15] end
grip[215],grip[219]=grip[210],grip[210]
local swing={[61]=0,[62]=1,[66]=2,[67]=3,[71]=2,[72]=4,[81]=0,[86]=2,[87]=4,[91]=3}

-- Only substitute the picture. Native timing, input, and hurtboxes are
-- preserved. Three swings use a clean outstretched arm under the new arc.
function steel.pose(e,p,base)
    local s=p.power
    local c=s.pose
    local id=base
    if c and deep.owns(c) then
        if c.kind=="forge" or (c.kind=="armory" and c.age<=27) then id=70
        elseif c.kind=="thrust" then id=c.age<4 and 60 or 62
        elseif c.kind=="quake" and c.age<=16 then id=c.age<=6 and 70 or c.age<=9 and 71 or 276
        else id=e.frame;c=nil end
    else c=nil end
    if (s.steel or c) and grip[id] and (c or id~=276) then
        e.sword={id=id,g=grip[id],cast=c,boost=s.steel}
        if id==61 or id==66 or id==67 then return 62 end
    end
    return id
end

local function weapon(sprite,info,x,y,flip)
    local g,c=info.g,info.cast
    local d=flip and -1 or 1
    local function part(u,v,w,h,dx,dy)
        sprite(sheet,{u,v,w,h},x+(flip and -dx-w or dx),y+dy,true,flip)
    end
    if c and info.id==70 then
        local size=c.kind=="forge" and math.min(5,floor(c.age/3)) or 4
        if info.boost then size=5 end
        part(128*size,1152,128,128,-64,-104)
    elseif c and c.kind=="thrust" and info.id==62 then
        -- Join the hilt and beveled point with a variable-length steel strip.
        local length=c.length
        if length<=30 then part(820,1158,66,36,-12,-18);return end
        for offset=11,length-14,192 do
            part(960,1152,math.min(192,length-13-offset),10,offset,-5)
        end
        part(820,1158,25,36,-12,-18)
        part(869,1158,15,36,length-14,-18)
        for i=1,3 do
            local delta=(c.age*43+i*171)%length
            sprite("mods/family/supers.bmp",{(c.age+i)%6*96,96*art.spark,96,96},
                   x+d*delta-48,y-48,true,flip)
        end
    elseif info.id==276 then
        part(576,270,192,41,-96,-18)
    elseif not c or info.boost then
        local trail=swing[info.id]
        if trail and not c then part(trail*192,1568,192,192,-96,-96) end
        local a=(g[3]/10)%36
        part(a%6*192,floor(a/6)*192,192,192,-96,-96)
    else
        -- A small regular blade as the plunge starts.
        part(820,1158,66,36,-12,-18)
    end
end

local function paint(info,sprite,body,r,x,y,flip)
    local g=info.g
    local gx,gy=x+(flip and r[3]-g[1] or g[1]),y+g[2]
    local cut=g[4]
    local function piece(left,top,w,h)
        body({r[1]+left,r[2]+top,w,h},x+(flip and r[3]-left-w or left),y+top)
    end
    if info.cast and info.id==70 then
        piece(30,0,r[3]-30,17)
        piece(0,17,r[3],r[4]-17)
    elseif cut=="plant" then
        piece(0,0,r[3],57)
        piece(0,57,36,r[4]-57)
        piece(45,57,r[3]-45,5)
        piece(50,62,r[3]-50,5)
    elseif cut=="back" then
        piece(31,0,r[3]-31,r[4])
    elseif info.id==73 or info.id==88 then
        piece(0,0,r[3],64)
        piece(0,64,cut,r[4]-64)
    elseif info.id==61 or info.id==62 or info.id==66 or info.id==67 then
        piece(0,0,48,48)
        piece(0,48,39,r[4]-48)
    elseif cut=="behind" then
        weapon(sprite,info,gx,gy,flip)
        body(r,x,y)
        return
    elseif info.cast and info.id==60 and not info.boost then
        body(r,x,y)
        return
    elseif type(cut)=="number" then piece(0,0,cut,r[4])
    else body(r,x,y) end
    weapon(sprite,info,gx,gy,flip)
end

local function ground(ctx,c,camera)
    local age=c.age-10
    if age<0 or age>13 then return end
    local f=math.min(5,floor(age/2))
    ctx.sprite(sheet,{f%3*384,1280+floor(f/3)*144,384,144},c.x-camera-192,c.z-72,true)
end

-- Draw the replacement in the actor's own depth and motion group. Restrict
-- the substitution to its exact body sprite, leaving labels and shadows alone.
function steel.draw(state,ctx,bounds,draw,fx)
    local view=state.view
    local slots,background={},{}
    if view then
        for _,e in ipairs(view.items) do
            if e.sword then
                e.sword.resource,e.sword.rect=pictures.picture(e.record.data,e.frame,e.pic_offset)
                slots[e.index]=e.sword
            end
        end
        for _,c in ipairs(state.match.casts or {}) do
            if c.kind=="quake" or c.kind=="armory" then background[#background+1]=c end
        end
    end
    if not next(slots) and #background==0 then return draw(state,ctx,bounds) end
    local motion,sprite,world=ctx.motion,ctx.sprite,ctx.world_sprite
    local current
    function ctx.motion(...)
        -- The scrolling stage uses its own motion groups. Wait for the first
        -- real item so cracks and rear swords sit between the floor and actors.
        local id=...
        if background and id and state.match.items[id] then
            for _,c in ipairs(background) do
                if c.kind=="quake" then ground(ctx,c,view.camera)
                else steel.arsenal(ctx,c,view.camera,fx,false) end
            end
            background=nil
        end
        current=slots[id]
        return motion(...)
    end
    local function matches(name,r)
        return current and name==current.resource and r[1]==current.rect[1] and r[2]==current.rect[2]
    end
    function ctx.sprite(name,r,x,y,keyed,flip,...)
        if not matches(name,r) then return sprite(name,r,x,y,keyed,flip,...) end
        paint(current,sprite,function(rect,u,v) sprite(name,rect,u,v,keyed,flip) end,r,x,y,flip)
    end
    function ctx.world_sprite(name,r,x,y,flip,...)
        if not matches(name,r) then return world(name,r,x,y,flip,...) end
        local lighting={...}
        paint(current,sprite,function(rect,u,v) world(name,rect,u,v,flip,table.unpack(lighting)) end,r,x,y,flip)
    end
    draw(state,ctx,bounds)
    ctx.motion,ctx.sprite,ctx.world_sprite=motion,sprite,world
end

function steel.arsenal(ctx,c,camera,sprite,front)
    for _,n in ipairs(c.nodes) do
        if (n.z>c.z+12)==front then
            local x,z,h=floor(n.x-camera),floor(n.z),n.height
            local y=z-h
            if n.age<5 then
                local w=13-abs(n.age)*2
                ctx.fill(x-w,z-1,w*2,2,255,170,42)
                ctx.fill(x-2,z-3,4,4,255,255,221)
            end
            if h>0 and y<550 and y>=48 then
                local len=math.min(38,math.max(0,h-37))
                if len>0 then
                    ctx.fill(x-1,y+37,2,len,255,191,64,156)
                    ctx.fill(x+4,y+33,1,len,255,255,239,192)
                end
                ctx.sprite(sheet,{768,1154,48,math.min(h,48)},x-24,y,true)
                if n.age%6==2 then sprite(ctx,art.spark,2,x,y,1,0xffe579) end
            end
        end
    end
end

function steel.effect(ctx,c,camera,sprite)
    local x,z,t=c.x-camera,c.z,c.age-1
    if c.kind=="armory" then steel.arsenal(ctx,c,camera,sprite,true)
    elseif c.kind=="forge" then
        local p=c.p
        x,z=p.x_int-camera,p.z_int+p.y_int
        sprite(ctx,art.ring,t,x,p.z_int,1,0xffc455)
        for i=1,7 do
            local angle=t*.34+i*2.4
            local rad=48-t*2
            sprite(ctx,art.spark,i+t,x+math.cos(angle)*rad,z-54-t*5+math.sin(angle)*rad,1,0xffea89)
        end
        if t>=13 then sprite(ctx,art.focus,t,x,z-115,1,0xffdc77) end
    elseif c.kind=="quake" and t>=9 then
        local age=t-9
        if age<6 then sprite(ctx,art.impact,age,x,z-8,1,0xffc03a) end
        for i=1,26 do
            local a=i*2.4
            local h=age*(8+i%8-age*.86)
            if h>0 then
                local dx=floor(x+math.cos(a)*math.min(184,age*17+i*2))
                local dy=floor(z+math.sin(a)*age*3-h)
                local w=3+i%5
                ctx.fill(dx,dy,w,w,55,37,41)
                ctx.fill(dx,dy,w-1,w-2,162,110,74)
                ctx.fill(dx,dy,w-2,1,255,213,118)
            end
        end
    end
end
return steel
