
async function loadCSV(){
    try{
        // Fetch from API instead of CSV
        const response = await fetch('/api/characters');
        const json = await response.json();
        const characters = json.data || json; // Handle both formats
        
        // Characters are already cleaned by the API
        displayCharacters(characters);
        console.log('Data loaded from API', characters);
        console.log(`Last updated: ${json.lastUpdate || 'Unknown'}`);
    }
    catch (error){
        console.error('Error loading from API:', error);
        // Fallback to CSV if API fails
        try {
            const response = await fetch('/CSV/genshin.csv');
            const data = await response.text();
            const characters = parseCSV(data);
            const cleanedCharacters = cleanAllData(characters);
            displayCharacters(cleanedCharacters);
            console.log('Loaded from CSV fallback');
        } catch (fallbackError) {
            console.error('Both API and CSV failed:', fallbackError);
        }
    }
}

function displayCharacters(cleanedCharacters){
    const container = document.querySelector('.character-card');
    if (!container) {
        console.warn('Character container not found');
        return;
    }

    container.innerHTML = cleanedCharacters.map(char => {
        const icon = char.icon_url || 'https://via.placeholder.com/96?text=No+Icon';
        const usage = Number.isFinite(char.abyss_usage_rate) ? `${char.abyss_usage_rate}%` : 'N/A';
        return `
            <div class="card">
                <img class="card__icon" src="${icon}" alt="${char.character_name} icon" loading="lazy">
                <div class="card__body">
                    <div class="card__title">${char.character_name} (${char.rarity}★)</div>
                    <div class="card__meta">${char.region} · ${char.vision} · ${char.weapon_type}</div>
                    <div class="card__stats">HP ${char.hp_90_90} | ATK ${char.atk_90_90} | DEF ${char.def_90_90}</div>
                    <div class="card__affil">${char.affiliation || '—'}</div>
                    <div class="card__usage">Abyss usage: ${usage}</div>
                </div>
            </div>
        `;
    }).join('');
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
    'affiliation',
    'icon_url',
    'abyss_usage_rate'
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
        selected[col] = character[col] ?? '';
    });

    const toTrimmed = value => (value || '').trim();
    const toNumber = value => {
        const num = Number(value);
        return Number.isFinite(num) ? num : 0;
    };

    return {
        character_name: toTrimmed(selected.character_name),
        rarity: parseInt(selected.rarity, 10),
        region: toTrimmed(selected.region),
        vision: toTrimmed(selected.vision),
        weapon_type: toTrimmed(selected.weapon_type),
        hp_90_90: parseInt(selected.hp_90_90, 10),
        atk_90_90: parseInt(selected.atk_90_90, 10),
        def_90_90: parseInt(selected.def_90_90, 10),
        limited: selected.limited === 'TRUE',
        affiliation: toTrimmed(selected.affiliation),
        icon_url: toTrimmed(selected.icon_url),
        abyss_usage_rate: toNumber(selected.abyss_usage_rate)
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