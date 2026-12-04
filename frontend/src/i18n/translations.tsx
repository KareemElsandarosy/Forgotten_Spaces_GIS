import React, { createContext, useContext, useEffect, useState } from 'react';
import { NavSection } from '../types/gis';

export type Lang = 'en' | 'ar';

interface LangContextValue {
  lang: Lang;
  toggleLang: () => void;
  t: (key: string) => string;
  isRtl: boolean;
}

const dict: Record<Lang, Record<string, string>> = {
  en: {
    brand_title: 'FORGOTTEN SPACES',
    brand_sub: 'Urban GIS Intelligence',
    study_area_label: 'Study Area',
    study_area_val: 'New Damietta City, Egypt',
    qgis_mcp: 'QGIS Desktop MCP',
    connected: 'Connected',
    readonly: 'Read-Only',
    lang_btn: 'العربية',

    nav_dashboard: 'Overview Dashboard',
    nav_map: 'Interactive GIS Map',
    nav_analysis: 'Spatial Analysis Center',
    nav_explorer: 'Forgotten Spaces Explorer',
    nav_details: 'Space Details',
    nav_suitability: 'Suitability Analysis',
    nav_priority: 'Development Priority (FSPI)',
    nav_scenarios: 'Scenario Planning',
    nav_environmental: 'Environmental & Social',
    nav_reports: 'Reports & Map Exports',
    nav_data: 'Data Management',
    nav_qgis: 'QGIS Connection & Status',

    dash_title: 'Overview Dashboard',
    dash_sub: 'Real-time urban spatial intelligence calculated from PostgreSQL/PostGIS & QGIS layers',
    dash_open_map: 'Open Interactive GIS Map',
    kpi_total_spaces: 'Total Identified Spaces',
    kpi_total_area: 'Total Vacant / Underutilized Area',
    kpi_high_prio: 'High Priority Spaces',
    kpi_med_low: 'Medium / Low Priority',
    kpi_pop_served: 'Population Potentially Served',
    kpi_existing_green: 'Total Existing Green Space',
    kpi_potential_green: 'Potential Additional Green Space',
    kpi_ingested: 'Ingested Vector Features',
    chart_priority: 'Priority Distribution (FSPI)',
    chart_landuse: 'New Damietta Land Use (OSM)',
    chart_recommended: 'Recommended Redevelopment Options',

    map_title: 'Interactive Web GIS Map — New Damietta',
    map_layers: 'Map Layers',
    map_filter: 'Filter layers...',
    map_digitize: 'Digitize Space',
    map_cancel_digitize: 'Cancel Digitize',
    map_save_poly: 'Save Polygon',
    map_open_profile: 'Open Full Space Profile',

    ana_title: 'Advanced Geospatial Analysis Center',
    ana_sub: 'Reproducible metric spatial workflows (EPSG:32636 UTM 36N, NetworkX Road Graph, Getis-Ord Gi* Statistics)',
    ana_buffer_title: 'Metric Buffer & Coverage',
    ana_target_layer: 'Target Layer',
    ana_buffer_dist: 'Buffer Distance (meters)',
    ana_run_buffer: 'Run Buffer Analysis',
    ana_acc_title: 'Euclidean vs. Network Walking',
    ana_walk_thresh: 'Walking Threshold (meters)',
    ana_run_acc: 'Analyze Park Accessibility',
    ana_hot_title: 'Getis-Ord Gi* Hotspot Analysis',
    ana_target_var: 'Target Variable',
    ana_bandwidth: 'Spatial Bandwidth (meters)',
    ana_run_hot: 'Compute Gi* Z-Scores',

    exp_title: 'Forgotten Spaces Explorer',
    exp_sub: 'Distinguishing vacant land, abandoned spaces, and underutilized spaces with verification status',
    exp_search: 'Search code or name...',
    exp_all_prio: 'All Priorities',
    exp_all_types: 'All Classifications',
    exp_inspect: 'Inspect →',

    det_metrics: 'Spatial & Environmental Metrics',
    det_suitability: 'Alternative Land-Use Suitability',
    det_verification: 'Field & Analyst Verification',
    det_save_verif: 'Save Verification Update',

    suit_title: 'Multi-Criteria Suitability Analysis (WLC & AHP)',
    suit_sub: 'Evaluate forgotten spaces across 6 alternative urban land uses with Saaty AHP Consistency Ratio checks',
    suit_ahp_title: 'AHP Pairwise Comparison & Consistency Ratio (CR)',
    suit_ahp_btn: 'Compute AHP Weights & Check Consistency',

    fspi_title: 'Development Priority — Forgotten Space Priority Index (FSPI)',
    fspi_weights_title: 'Configurable FSPI Criteria Weights',
    fspi_recalc: 'Recalculate & Normalize FSPI',

    scen_title: 'What-If Redevelopment Scenario Planning',
    scen_sub: 'Compare modeled urban outcomes across alternative redevelopment strategies',
    scen_chart: 'Scenario Comparison (Population Served vs. Underserved Reached)',

    env_title: 'Environmental & Social Intelligence',
    env_sub: 'Environmental equity, green-space accessibility gaps, NDVI/urban heat indicators, and population demand',
    env_equity_title: 'Neighborhood Environmental Equity Comparison',
    env_sat_title: 'Satellite NDVI & Urban Heat (LST) Status',
    env_measured_title: 'Measured vs. Modeled Indicators',

    rep_title: 'Reports & Map Exports',
    rep_sub: 'Generate city-wide PDF reports, CSV priority inventories, and GeoJSON spatial datasets',
    rep_pdf: 'City-Wide PDF Assessment Report',
    rep_csv: 'FSPI & Suitability CSV Table',
    rep_geojson: 'Forgotten Spaces GeoJSON',

    data_title: 'Data Management & Provenance',
    data_sub: 'Import vector datasets, validate geometries, inspect CRS, and track dataset provenance',
    data_upload: 'Import GeoJSON Dataset (with Geometry Validation)',
    data_sources: 'Documented Data Sources',
    data_history: 'Recent Processing History',

    qgis_title: 'QGIS Connection & System Status',
    qgis_sub: 'Localhost-only QGIS MCP socket integration (FastAPI Backend ↔ QGIS Desktop 4.x TCP 127.0.0.1:9876)',
    qgis_refresh: 'Refresh Status',
    qgis_run_model: 'Run Forgotten Space Evaluation Model',
    qgis_capture: 'Capture QGIS Canvas',
    qgis_loaded_layers: 'Layers Loaded in QGIS Desktop',
  },
  ar: {
    brand_title: 'المساحات المنسية',
    brand_sub: 'منصة الذكاء المكاني الحضري',
    study_area_label: 'منطقة الدراسة',
    study_area_val: 'مدينة دمياط الجديدة، مصر',
    qgis_mcp: 'اتصال QGIS Desktop MCP',
    connected: 'متصل',
    readonly: 'للقراءة فقط',
    lang_btn: 'English',

    nav_dashboard: 'لوحة المعلومات العامة',
    nav_map: 'الخريطة التفاعلية GIS',
    nav_analysis: 'مركز التحليل المكاني',
    nav_explorer: 'مستكشف المساحات المنسية',
    nav_details: 'تفاصيل المساحة',
    nav_suitability: 'تحليل الملاءمة المكانية',
    nav_priority: 'أولوية التطوير (FSPI)',
    nav_scenarios: 'تخطيط السيناريوهات',
    nav_environmental: 'التحليل البيئي والاجتماعي',
    nav_reports: 'التقارير وتصدير الخرائط',
    nav_data: 'إدارة البيانات والمصادر',
    nav_qgis: 'حالة اتصال QGIS والنظام',

    dash_title: 'لوحة المعلومات العامة',
    dash_sub: 'مؤشرات الذكاء المكاني المحسوبة لحظياً من قاعدة البيانات وطبقات QGIS',
    dash_open_map: 'فتح الخريطة التفاعلية',
    kpi_total_spaces: 'إجمالي المساحات المكتشفة',
    kpi_total_area: 'إجمالي المساحة الشاغرة / غير المستغلة',
    kpi_high_prio: 'مساحات عالية الأولوية',
    kpi_med_low: 'أولوية متوسطة / منخفضة',
    kpi_pop_served: 'السكان المتوقع خدمتهم',
    kpi_existing_green: 'المساحات الخضراء الحالية',
    kpi_potential_green: 'مساحات خضراء إضافية مقترحة',
    kpi_ingested: 'العناصر الجغرافية المستوردة',
    chart_priority: 'توزيع الأولويات (FSPI)',
    chart_landuse: 'استخدامات الأراضي في دمياط الجديدة',
    chart_recommended: 'الاستخدامات المقترحة لإعادة التطوير',

    map_title: 'خريطة الويب التفاعلية — دمياط الجديدة',
    map_layers: 'طبقات الخريطة',
    map_filter: 'بحث في الطبقات...',
    map_digitize: 'رسم مساحة جديدة',
    map_cancel_digitize: 'إلغاء الرسم',
    map_save_poly: 'حفظ المضلع',
    map_open_profile: 'فتح الملف الكامل للمساحة',

    ana_title: 'مركز التحليل المكاني المتقدم',
    ana_sub: 'تحليلات مكانية مترية قابلة للتكرار (نظام EPSG:32636، شبكة الطرق NetworkX، إحصاء Getis-Ord Gi*)',
    ana_buffer_title: 'تحليل النطاق (Buffer) والتغطية',
    ana_target_layer: 'الطبقة المستهدفة',
    ana_buffer_dist: 'مسافة النطاق (بالمتر)',
    ana_run_buffer: 'تشغيل تحليل النطاق',
    ana_acc_title: 'إمكانية الوصول (المباشر vs شبكة الطرق)',
    ana_walk_thresh: 'حد مسافة المشي (بالمتر)',
    ana_run_acc: 'تحليل الوصول للحدائق',
    ana_hot_title: 'تحليل البؤر الساخنة Getis-Ord Gi*',
    ana_target_var: 'المتغير المستهدف',
    ana_bandwidth: 'نطاق الجوار المكاني (بالمتر)',
    ana_run_hot: 'حساب قيم Z-Score',

    exp_title: 'مستكشف المساحات المنسية',
    exp_sub: 'التمييز بين الأراضي الفضاء والمساحات المهجورة وغير المستغلة مع حالة التحقق الميداني',
    exp_search: 'ابحث بالكود أو الاسم...',
    exp_all_prio: 'كل الأولويات',
    exp_all_types: 'كل التصنيفات',
    exp_inspect: 'معاينة ←',

    det_metrics: 'المؤشرات المكانية والبيئية',
    det_suitability: 'ملاءمة البدائل التخطيطية',
    det_verification: 'التحقق الميداني وتحديث البيانات',
    det_save_verif: 'حفظ تحديث التحقق',

    suit_title: 'تحليل الملاءمة متعدد المعايير (WLC & AHP)',
    suit_sub: 'تقييم المساحات عبر 6 بدائل استخدامات أراضي مع فحص نسبة الاتساق (CR) بطريقة AHP',
    suit_ahp_title: 'مقارنة المعايير الثنائية وفحص الاتساق (AHP CR)',
    suit_ahp_btn: 'حساب الأوزان وفحص الاتساق',

    fspi_title: 'أولوية التطوير — مؤشر أولوية المساحات المنسية (FSPI)',
    fspi_weights_title: 'تخصيص أوزان معايير مؤشر FSPI',
    fspi_recalc: 'إعادة حساب المؤشر',

    scen_title: 'تخطيط سيناريوهات إعادة التطوير (What-If)',
    scen_sub: 'مقارنة التأثيرات العمرانية والاجتماعية المتوقعة بين سيناريوهات التطوير المختلفة',
    scen_chart: 'مقارنة السيناريوهات (السكان المخدومين مقابل المناطق المحرومة)',

    env_title: 'الذكاء البيئي والاجتماعي',
    env_sub: 'العدالة البيئية، فجوات الوصول للمساحات الخضراء، مؤشرات الغطاء النباتي والحرارة، والطلب السكاني',
    env_equity_title: 'مقارنة العدالة البيئية حسب المنطقة',
    env_sat_title: 'حالة صور الأقمار الصناعية (NDVI / LST)',
    env_measured_title: 'التمييز بين البيانات المقاسة والمقدرة',

    rep_title: 'التقارير وتصدير الخرائط',
    rep_sub: 'إصدار تقارير PDF شاملة للمدينة وتصدير جداول CSV وملفات GeoJSON',
    rep_pdf: 'تقرير تقييم المدينة الشامل (PDF)',
    rep_csv: 'جدول الأولويات والملاءمة (CSV)',
    rep_geojson: 'طبقة المساحات المنسية (GeoJSON)',

    data_title: 'إدارة البيانات وتتبع المصادر',
    data_sub: 'استيراد طبقات GeoJSON، فحص صحة الهندسة المكانية، وتتبع سجل المعالجات',
    data_upload: 'استيراد ملف GeoJSON (مع فحص صحة الأشكال)',
    data_sources: 'مصادر البيانات الموثقة',
    data_history: 'سجل عمليات المعالجة الأخيرة',

    qgis_title: 'حالة اتصال QGIS والنظام',
    qgis_sub: 'ربط مباشر وآمن مع QGIS Desktop 4.x عبر المنفذ المحلي 127.0.0.1:9876',
    qgis_refresh: 'تحديث الحالة',
    qgis_run_model: 'تشغيل نموذج تقييم المساحات المنسية في QGIS',
    qgis_capture: 'التقاط صورة شاشة من QGIS',
    qgis_loaded_layers: 'الطبقات المفتوحة حالياً في QGIS Desktop',
  },
};

const LangContext = createContext<LangContextValue>({
  lang: 'en',
  toggleLang: () => {},
  t: (k) => k,
  isRtl: false,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('fs_lang');
    return saved === 'ar' ? 'ar' : 'en';
  });

  useEffect(() => {
    localStorage.setItem('fs_lang', lang);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  const t = (key: string) => dict[lang][key] ?? dict.en[key] ?? key;

  return (
    <LangContext.Provider value={{ lang, toggleLang, t, isRtl: lang === 'ar' }}>
      {children}
    </LangContext.Provider>
  );
};

export const useLang = () => useContext(LangContext);

export const navKeyMap: Record<NavSection, string> = {
  dashboard: 'nav_dashboard',
  map: 'nav_map',
  analysis: 'nav_analysis',
  explorer: 'nav_explorer',
  details: 'nav_details',
  suitability: 'nav_suitability',
  priority: 'nav_priority',
  scenarios: 'nav_scenarios',
  environmental: 'nav_environmental',
  reports: 'nav_reports',
  data: 'nav_data',
  qgis: 'nav_qgis',
};
