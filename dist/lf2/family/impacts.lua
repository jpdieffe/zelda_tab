-- OpenLF2 1.2.1 draws both effects via the match screen's sprite callback.
-- Leave hit detection, damage, timing and the actual health bars alone.
return function(screen)
    local draw = screen.draw
    function screen.draw(state, context, bounds)
        local sprite = context.sprite
        context.sprite = function(sheet, rect, ...)
            if sheet == "pe/bars" and rect[1] == 0 and rect[2] == 20
                    and rect[3] == 1 and rect[4] == 3 then
                return -- low-health face mark
            end
            if sheet == "pe/spark" and rect[2] >= 128 then
                -- The lower pair of rows are sharp hits. Use the corresponding
                -- large or small regular impact flash from the upper pair.
                rect = {rect[1], rect[2] - 128, rect[3], rect[4]}
            end
            sprite(sheet, rect, ...)
        end
        draw(state, context, bounds)
        context.sprite = sprite
    end
    return screen
end
