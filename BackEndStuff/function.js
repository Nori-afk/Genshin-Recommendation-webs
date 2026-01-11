
async function loadCSV(){
    try{
        const response = await fetch('/CSV/genshin.csv');
        const data = await response.text();
        
  
        const characters = parseCSV(data);
        
       
        const cleanedCharacters = cleanAllData(characters);
        
       
        displayCharacters(cleanedCharacters);
        
        console.log(' Data loaded and cleaned', cleanedCharacters);
    }
    catch (error){
        console.error(' Error loading CSV file:', error);
    }
}

  function displayCharacters(cleanedCharacters){
 console.log('Displaying characters:', cleanedCharacters);
  }

function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    const characters = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        const character = {};
        headers.forEach((header, index) => {
            character[header] = values[index] || ''; // Handle missing values
        });
        characters.push(character);
    }
    return characters;
}

const NEEDED_COLUMNS= [
    'character_name',
    'rarity',
    'region',
    'vision',
    'weapon_type',
    'hp_90_90',
    'atk_90_90',
    'def_90_90',
    'limited',
    'affiliation'
];

function selectColumns(character, neededColumns) {
    const cleaned = {};
    neededColumns.forEach(col => {
        cleaned[col] = character[col];
    });
    return cleaned;
}

function removeEmptyRows(characters) {
    
    return characters.filter(char => {
        return char.character_name && char.character_name.trim() !== '';
    });

}

function convertTypes(character) {
    return {
        character_name: character.character_name,          
        rarity: parseInt(character.rarity),              
        region: character.region,                          
        vision: character.vision,                         
        weapon_type: character.weapon_type,              
        hp_90_90: parseInt(character.hp_90_90),          
        atk_90_90: parseInt(character.atk_90_90),      
        def_90_90: parseInt(character.def_90_90),       
        limited: character.limited === 'TRUE',           
        affiliation: character.affiliation                
    };
}
function cleanCharacterData(character) {
  
    const selected = {};
    NEEDED_COLUMNS.forEach(col => {
        selected[col] = character[col];
    });
    

    return {
        character_name: selected.character_name.trim(),
        rarity: parseInt(selected.rarity),
        region: selected.region.trim(),
        vision: selected.vision.trim(),
        weapon_type: selected.weapon_type.trim(),
        hp_90_90: parseInt(selected.hp_90_90),
        atk_90_90: parseInt(selected.atk_90_90),
        def_90_90: parseInt(selected.def_90_90),
        limited: selected.limited === 'TRUE',
        affiliation: selected.affiliation.trim()
    };
}

function cleanAllData(characters) {
    return characters
        .filter(char => char.character_name && char.character_name.trim() !== '')  // Remove empty
        .map(char => cleanCharacterData(char));                                     // Clean each row
}

document.addEventListener('DOMContentLoaded', () => {
    loadCSV();
});