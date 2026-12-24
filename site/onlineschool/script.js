document.addEventListener("DOMContentLoaded", function () {

    /* =========================
       TOP PAGE FAQ
    ========================= */
    const faqTopQuestions = document.querySelectorAll(".faqtop-question");

    faqTopQuestions.forEach(function (question) {
        question.addEventListener("click", function () {
            const currentItem = question.closest(".faqtop-item");

            // 他の質問を閉じる
            document.querySelectorAll(".faqtop-item").forEach(function (item) {
                if (item !== currentItem) {
                    item.classList.remove("is-open");
                }
            });

            // クリックした質問を開閉
            currentItem.classList.toggle("is-open");
        });
    });


    /* =========================
       FAQ DETAIL PAGE
    ========================= */
    const faqPageQuestions = document.querySelectorAll(".faqpage-question");

    faqPageQuestions.forEach(function (question) {
        question.addEventListener("click", function () {
            const currentItem = question.closest(".faqpage-item");

            // 他の質問を閉じる
            document.querySelectorAll(".faqpage-item").forEach(function (item) {
                if (item !== currentItem) {
                    item.classList.remove("is-open");
                }
            });

            // クリックした質問を開閉
            currentItem.classList.toggle("is-open");
        });
    });


    /* =========================
       スクロールアニメーション（共通設定）
    ========================= */
    // 画面内に入ったら is-show をつける対象をここにまとめて指定します
    const animatedElements = document.querySelectorAll(
        ".whyus-title, .price-title, .voice-title, .faq-title, .case-heading"
    );

    if (animatedElements.length > 0) {
        const observer = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-show");
                    observer.unobserve(entry.target); // 一度表示されたら監視を解除
                }
            });
        }, {
            threshold: 0.3 // 要素が30%見えたら発動
        });

        animatedElements.forEach(function(el) {
            observer.observe(el);
        });
    }

}); // DOMContentLoaded 終了


/* =========================
   トップへ戻るボタンの表示制御
========================= */
window.addEventListener('scroll', () => {
    const topBtn = document.querySelector('.to-top-btn');
    if (topBtn) {
        if (window.scrollY > 100) {
            topBtn.classList.add('is-show');
        } else {
            topBtn.classList.remove('is-show');
        }
    }
});