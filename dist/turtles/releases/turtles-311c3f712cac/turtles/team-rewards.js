export const TEAM_REWARDS={
 animal:{name:'Animal powers',prompt:'Answer both questions to earn 45 seconds of animal powers.',ready:'Transform!'},
 heal:{name:'Full-team health',prompt:'Answer both questions to fill Dad, JJ and Michelle’s health!',ready:'Heal everyone!'},
 ambush:{name:'50-enemy ambush',prompt:'Answer both questions to summon 50 Foot Soldiers streaming in from the right for 30 seconds!',ready:'Bring on 50!'},
};
export const nextReward=id=>{const keys=Object.keys(TEAM_REWARDS);return keys[(keys.indexOf(id)+1)%keys.length];};
