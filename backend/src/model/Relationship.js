import Languages from "./Languages.js";
import Pois from "./Pois.js";
import PoiTranslations from "./PoiTranslations.js";
import Tours from "./Tours.js";
import TourTranslations from "./TourTranslations.js";
import TourPois from "./TourPois.js";
import PoiListens from "./PoiListens.js";

// =========================================================
// POI - PoiTranslations
// =========================================================

Pois.hasMany(PoiTranslations, {
    foreignKey: "poi_id",
    as: "translations",
});

PoiTranslations.belongsTo(Pois, {
    foreignKey: "poi_id",
    as: "poi",
});

// =========================================================
// POI - PoiListens
// =========================================================

Pois.hasMany(PoiListens, {
    foreignKey: "poi_id",
    as: "listens",
});

PoiListens.belongsTo(Pois, {
    foreignKey: "poi_id",
    as: "poi",
});

// =========================================================
// Language - PoiTranslations
// =========================================================

Languages.hasMany(PoiTranslations, {
    foreignKey: "language_code",
    sourceKey: "code",
    as: "poiTranslations",
});

PoiTranslations.belongsTo(Languages, {
    foreignKey: "language_code",
    targetKey: "code",
    as: "language",
});

// =========================================================
// Language - TourTranslations
// =========================================================

Languages.hasMany(TourTranslations, {
    foreignKey: "language_code",
    sourceKey: "code",
    as: "tourTranslations",
});

TourTranslations.belongsTo(Languages, {
    foreignKey: "language_code",
    targetKey: "code",
    as: "language",
});

// =========================================================
// Tour - TourTranslations
// =========================================================

Tours.hasMany(TourTranslations, {
    foreignKey: "tour_id",
    as: "translations",
});

TourTranslations.belongsTo(Tours, {
    foreignKey: "tour_id",
    as: "tour",
});

// =========================================================
// Tour - TourPois
// =========================================================

Tours.hasMany(TourPois, {
    foreignKey: "tour_id",
    as: "stops",
});

TourPois.belongsTo(Tours, {
    foreignKey: "tour_id",
    as: "tour",
});

// =========================================================
// TourPois - POI
// =========================================================

TourPois.belongsTo(Pois, {
    foreignKey: "poi_id",
    as: "poi",
});

Pois.hasMany(TourPois, {
    foreignKey: "poi_id",
    as: "tourStops",
});
