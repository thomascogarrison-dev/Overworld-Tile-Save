//% color="#26734D" icon="\uf0c7"
namespace overworldSave {
    const FORMAT_VERSION = 1;

    /**
     * Save a complete Overworld grid.
     * Pass the same 2D TileMapData array that you pass to overworld.setOverworld16/8.
     */
    //% blockId=overworldtilesave_save_overworld
    //% block="save overworld $maps as $name"
    //% maps.shadow=variables_get
    //% maps.defl=overworldMaps
    //% name.defl="world1"
    //% weight=100
    //% group="Overworld saves"
    export function saveOverworld(maps: tiles.TileMapData[][], name: string): boolean {
        if (!maps || !name.length || maps.length > 255) return false;

        // Mark the save invalid until every tilemap and the grid metadata are written.
        settings.writeNumber(name + "-ots-valid", 0);

        const metadata: number[] = [FORMAT_VERSION, maps.length];

        for (let row = 0; row < maps.length; row++) {
            const mapRow = maps[row] || [];
            if (mapRow.length > 255) return false;
            metadata.push(mapRow.length);

            for (let col = 0; col < mapRow.length; col++) {
                const map = mapRow[col];
                metadata.push(map ? 1 : 0);

                  if (map) {
                    // TilemapGen's serializer preserves the tile data, wall layer,
                    // tileset images, and tile scale.
                    tilegen.saveTilemap(mapKey(name, row, col), map);
                }
            }
        }

        settings.writeBuffer(name + "-ots-meta", Buffer.fromArray(metadata));
        settings.writeNumber(name + "-ots-valid", FORMAT_VERSION);
        return true;
    }
//% blockId=overworldtilesave_reload_tilemap
//% block="reload current tilemap"
//% weight=40
//% group="Tilemap saves"
export function reloadCurrentTilemap(): void {
    const current = tiles.getTilemap()

    if (!current) return

    const blank = tiles.createTilemap(
        current.getTilemapData(),
        current.getTileset(),
        current.getTileScale()
    )

    tiles.setTilemap(blank)
    tiles.setTilemap(current)
}
    /**
     * Rebuild the saved 2D grid. Pass the returned array to overworld.setOverworld16/8.
     */
    //% blockId=overworldtilesave_load_overworld
    //% block="load overworld $name"
    //% name.defl="world1"
    //% weight=90
    //% group="Overworld saves"
    export function loadOverworld(name: string): tiles.TileMapData[][] {
        if (!hasOverworld(name)) return [];

        const metadata = settings.readBuffer(name + "-ots-meta");
        if (!metadata || metadata.length < 2 || metadata[0] !== FORMAT_VERSION) {
            return [];
        }

        const rowCount = metadata[1];
        const result: tiles.TileMapData[][] = [];
        let index = 2;

        for (let row = 0; row < rowCount; row++) {
            if (index >= metadata.length) return [];
            const columnCount = metadata[index++];
            const mapRow: tiles.TileMapData[] = [];

            for (let col = 0; col < columnCount; col++) {
                if (index >= metadata.length) return [];
                const present = metadata[index++] !== 0;
                mapRow.push(present ? tilegen.readTilemap(mapKey(name, row, col)) : undefined);
            }

            result.push(mapRow);
        }

        return result;
    }

    //% blockId=overworldtilesave_has_overworld
    //% block="overworld save $name exists"
    //% name.defl="world1"
    //% weight=80
    //% group="Overworld saves"
    export function hasOverworld(name: string): boolean {
        return !!name && settings.readNumber(name + "-ots-valid") === FORMAT_VERSION;
    }

    /**
     * Save one TilemapGen-produced TileMapData value using the same serializer.
     * This is useful for generated maps that are not currently in the overworld grid.
     */
    //% blockId=overworldtilesave_save_tilemap
    //% block="save tilemap $map as $name"
    //% map.shadow=variables_get
    //% name.defl="generatedRoom"
    //% weight=70
    //% group="Tilemap saves"
    export function saveTilemap(map: tiles.TileMapData, name: string): void {
        if (!map || !name.length) return;
        settings.writeNumber(name + "-ots-map-valid", 0);
        tilegen.saveTilemap(name + "-ots-map", map);
        settings.writeNumber(name + "-ots-map-valid", FORMAT_VERSION);
    }

    //% blockId=overworldtilesave_load_tilemap
    //% block="load tilemap save $name"
    //% name.defl="generatedRoom"
    //% weight=60
    //% group="Tilemap saves"
    export function loadTilemap(name: string): tiles.TileMapData {
        if (!name || settings.readNumber(name + "-ots-map-valid") !== FORMAT_VERSION) {
            return undefined;
        }
        return tilegen.readTilemap(name + "-ots-map");
    }

    //% blockId=overworldtilesave_has_tilemap
    //% block="tilemap save $name exists"
    //% name.defl="generatedRoom"
    //% weight=50
    //% group="Tilemap saves"
    export function hasTilemap(name: string): boolean {
        return !!name && settings.readNumber(name + "-ots-map-valid") === FORMAT_VERSION;
    }

    function mapKey(name: string, row: number, col: number): string {
        return name + "-ots-" + row + "-" + col;
    }
}
