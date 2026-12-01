import Accounts from "./Accounts.js";
import Languages from "./Languages.js";
import Pois from "./Pois.js";
import PoiTranslations from "./PoiTranslations.js";
import Tours from "./Tours.js";
import TourTranslations from "./TourTranslations.js";
import TourPois from "./TourPois.js";
import Services from "./Services.js";
import ServiceTranslations from "./ServiceTranslations.js";
import PoiListens from "./PoiListens.js";
import Orders from "./Orders.js";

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
// Language - ServiceTranslations
// =========================================================

Languages.hasMany(ServiceTranslations, {
    foreignKey: "language_code",
    sourceKey: "code",
    as: "serviceTranslations",
});

ServiceTranslations.belongsTo(Languages, {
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

// =========================================================
// Service - ServiceTranslations
// =========================================================

Services.hasMany(ServiceTranslations, {
    foreignKey: "service_id",
    as: "translations",
});

ServiceTranslations.belongsTo(Services, {
    foreignKey: "service_id",
    as: "service",
});

// =========================================================
// Service - Orders
// =========================================================

Services.hasMany(Orders, {
    foreignKey: "service_id",
    as: "orders",
});

Orders.belongsTo(Services, {
    foreignKey: "service_id",
    as: "service",
});

// =========================================================
// Account - Orders confirmed_by
// =========================================================

Accounts.hasMany(Orders, {
    foreignKey: "confirmed_by",
    as: "confirmedOrders",
});

Orders.belongsTo(Accounts, {
    foreignKey: "confirmed_by",
    as: "confirmedBy",
});

// =========================================================
// Account - Orders checked_by
// =========================================================

Accounts.hasMany(Orders, {
    foreignKey: "checked_by",
    as: "checkedOrders",
});

Orders.belongsTo(Accounts, {
    foreignKey: "checked_by",
    as: "checkedBy",
});
