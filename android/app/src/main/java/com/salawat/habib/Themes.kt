package com.salawat.habib

/** ألوان الويدجت والإشعار حسب ما اختاره المستخدم في التطبيق (مولَّدة من THEMES في data.js) */
object Themes {
    data class P(val bg: Long, val card: Long, val card2: Long, val line: Long, val ink: Long, val ink2: Long, val mute: Long,
                 val gold: Long, val gold2: Long, val track: Long, val ongold: Long,
                 val wbg: Int, val wgold: Int, val wout: Int, val wchip: Int) {
        fun i(v: Long) = v.toInt()
    }
    val ALL = mapOf(
        "1" to P(0xFF0C1A16, 0xFF142C25, 0xFF183530, 0xFF24463D, 0xFFF4ECD8, 0xFFC9BFA6, 0xFF8FA39A, 0xFFD9B45F, 0xFFF0D58E, 0xFF22352F, 0xFF1A1206, R.drawable.wbg_1, R.drawable.wgold_1, R.drawable.wout_1, R.drawable.wchip_1),
        "2" to P(0xFF0B2A20, 0xFF134232, 0xFF18503C, 0xFF2A6550, 0xFFFBF5E6, 0xFFD8CCAE, 0xFF9DBCAC, 0xFFE2BD63, 0xFFF6DC93, 0xFF1A4A39, 0xFF1A1206, R.drawable.wbg_2, R.drawable.wgold_2, R.drawable.wout_2, R.drawable.wchip_2),
        "3" to P(0xFF0A1226, 0xFF142142, 0xFF1A2A52, 0xFF2A3A66, 0xFFF2ECDC, 0xFFC6C0AE, 0xFF8F9BBD, 0xFFD6B25E, 0xFFF1D58C, 0xFF1A2748, 0xFF1A1206, R.drawable.wbg_3, R.drawable.wgold_3, R.drawable.wout_3, R.drawable.wchip_3),
        "4" to P(0xFFF5EDDC, 0xFFFFFAF0, 0xFFF3E8D2, 0xFFE2D3B3, 0xFF3A2A16, 0xFF5E4A2E, 0xFF8D7A5C, 0xFFB8862C, 0xFF9A6D1C, 0xFFEADFC6, 0xFFFFFAF0, R.drawable.wbg_4, R.drawable.wgold_4, R.drawable.wout_4, R.drawable.wchip_4),
        "5" to P(0xFF2A0C14, 0xFF421622, 0xFF4F1C2A, 0xFF6B2C3C, 0xFFFBEFE0, 0xFFDCC6B0, 0xFFB99AA0, 0xFFE0B660, 0xFFF5D68E, 0xFF3A121D, 0xFF1A1206, R.drawable.wbg_5, R.drawable.wgold_5, R.drawable.wout_5, R.drawable.wchip_5),
        "6" to P(0xFF082628, 0xFF0F3D40, 0xFF134A4E, 0xFF22605F, 0xFFEEF8F4, 0xFFC2DCD6, 0xFF8AB7B1, 0xFFDCB661, 0xFFF2D891, 0xFF0D3638, 0xFF1A1206, R.drawable.wbg_6, R.drawable.wgold_6, R.drawable.wout_6, R.drawable.wchip_6),
        "7" to P(0xFFF3F6F4, 0xFFFFFFFF, 0xFFEAF3EE, 0xFFD7E5DD, 0xFF12352A, 0xFF2F5446, 0xFF6F8B80, 0xFF1F7A54, 0xFF176444, 0xFFE3ECE7, 0xFFFFFFFF, R.drawable.wbg_7, R.drawable.wgold_7, R.drawable.wout_7, R.drawable.wchip_7),
        "8" to P(0xFF0B0B0C, 0xFF18181B, 0xFF1F1F23, 0xFF2E2E33, 0xFFF5EFE3, 0xFFCFC6B4, 0xFF8F8A80, 0xFFD4B06A, 0xFFECD39A, 0xFF232327, 0xFF1A1206, R.drawable.wbg_8, R.drawable.wgold_8, R.drawable.wout_8, R.drawable.wchip_8)
    )
    fun of(id: String) = ALL[id] ?: ALL.getValue("1")
}
