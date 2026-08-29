// ============================================================
// 車ローンシミュレーター 完成版
// ============================================================


// ============================================================
// HTML要素
// ============================================================

const calculateButton =
    document.getElementById("calculate");

const bonusPaymentSelect =
    document.getElementById("bonusPayment");

const bonusSettings =
    document.getElementById("bonusSettings");

const bonusPaymentResult =
    document.getElementById("bonusPaymentResult");


// ============================================================
// グローバル変数
// ============================================================

let balanceChart = null;
let interestChart = null;


// ============================================================
// ボーナス払い表示・非表示
// ============================================================

if (bonusPaymentSelect) {

    bonusPaymentSelect.addEventListener(
        "change",
        function () {

            if (bonusPaymentSelect.value === "yes") {

                bonusSettings.style.display = "block";

            } else {

                bonusSettings.style.display = "none";

            }

        }
    );

}


// ============================================================
// 計算ボタン
// ============================================================

if (calculateButton) {

    calculateButton.addEventListener(
        "click",
        function () {

            // ==================================================
            // 入力値
            // ==================================================

            const carPrice =
                Number(
                    document.getElementById("carPrice").value
                );

            const downPayment =
                Number(
                    document.getElementById("downPayment").value
                );

            const interestRate =
                Number(
                    document.getElementById("interestRate").value
                );

            const loanYears =
                Number(
                    document.getElementById("loanYears").value
                );


            // ==================================================
            // 入力チェック
            // ==================================================

            if (!Number.isFinite(carPrice) || carPrice <= 0) {

                alert("車両価格を入力してください。");
                return;

            }


            if (!Number.isFinite(downPayment) || downPayment < 0) {

                alert("頭金は0円以上にしてください。");
                return;

            }


            if (downPayment >= carPrice) {

                alert("頭金は車両価格未満にしてください。");
                return;

            }


            if (!Number.isFinite(interestRate) || interestRate < 0) {

                alert("金利は0%以上にしてください。");
                return;

            }


            if (!Number.isFinite(loanYears) || loanYears <= 0) {

                alert("返済期間を入力してください。");
                return;

            }


            // ==================================================
            // 借入額
            // ==================================================

            const loanAmount =
                carPrice - downPayment;


            // ==================================================
            // 返済回数
            // ==================================================

            const totalMonths =
                Math.round(loanYears * 12);


            // ==================================================
            // 月利
            // ==================================================

            const monthlyRate =
                interestRate / 100 / 12;


            // ==================================================
            // ボーナス設定
            // ==================================================

            const useBonus =
                bonusPaymentSelect &&
                bonusPaymentSelect.value === "yes";


            let bonusAmount = 0;
            let bonusCount = 0;


            if (useBonus) {

                bonusAmount =
                    Number(
                        document.getElementById(
                            "bonusAmount"
                        ).value
                    );


                bonusCount =
                    Number(
                        document.getElementById(
                            "bonusCount"
                        ).value
                    );


                if (
                    !Number.isFinite(bonusAmount) ||
                    bonusAmount < 0
                ) {

                    alert(
                        "ボーナス月の加算額は0円以上にしてください。"
                    );

                    return;

                }


                if (
                    !Number.isFinite(bonusCount) ||
                    bonusCount <= 0
                ) {

                    alert(
                        "ボーナス回数を確認してください。"
                    );

                    return;

                }

            }


            // ==================================================
            // ローン計算
            // ==================================================

            const loanResult =
                calculateLoan(
                    loanAmount,
                    monthlyRate,
                    totalMonths,
                    bonusAmount,
                    bonusCount,
                    useBonus
                );


            // ==================================================
            // 結果取得
            // ==================================================

            const monthlyPayment =
                loanResult.monthlyPayment;

            const bonusMonthlyPayment =
                loanResult.bonusMonthlyPayment;

            const totalPayment =
                loanResult.totalPayment;

            const totalInterest =
                loanResult.totalInterest;


            // ==================================================
            // 基本結果表示
            // ==================================================

            document.getElementById(
                "loanAmount"
            ).textContent =
                Math.round(
                    loanAmount
                ).toLocaleString();


            document.getElementById(
                "monthlyPayment"
            ).textContent =
                Math.round(
                    monthlyPayment
                ).toLocaleString();


            document.getElementById(
                "totalPayment"
            ).textContent =
                Math.round(
                    totalPayment
                ).toLocaleString();


            document.getElementById(
                "totalInterest"
            ).textContent =
                Math.round(
                    totalInterest
                ).toLocaleString();


            // ==================================================
            // ボーナス結果
            // ==================================================

            if (
                useBonus &&
                bonusAmount > 0
            ) {

                bonusPaymentResult.style.display =
                    "flex";


                document.getElementById(
                    "bonusMonthlyPayment"
                ).textContent =
                    Math.round(
                        bonusMonthlyPayment
                    ).toLocaleString();

            } else {

                bonusPaymentResult.style.display =
                    "none";

            }


            // ==================================================
            // 返済予定表
            // ==================================================

            createPaymentSchedule(
                loanAmount,
                monthlyRate,
                totalMonths,
                monthlyPayment,
                bonusAmount,
                bonusCount,
                useBonus
            );


            // ==================================================
            // 返済期間比較
            // ==================================================

            createComparison(
                loanAmount,
                interestRate
            );


            // ==================================================
            // 維持費
            // ==================================================

            calculateMaintenance(
                monthlyPayment
            );


            // ==================================================
            // 購入診断
            // ==================================================

            runDiagnosis(
                monthlyPayment
            );

        }
    );

}


// ============================================================
// ローン計算
// ============================================================
//
// ボーナス払いを「追加返済」として現在価値に組み込みます。
// これにより、通常月の返済額も正しく変化します。
//
// 例
// 通常月 25,000円
// ボーナス月 25,000 + 50,000 = 75,000円
//
// ボーナス分を先に単純加算するのではなく、
// ローン残高が実際にどう減るかを計算します。
// ============================================================

function calculateLoan(
    loanAmount,
    monthlyRate,
    totalMonths,
    bonusAmount,
    bonusCount,
    useBonus
) {

    let monthlyPayment = 0;


    // ==================================================
    // 金利0%
    // ==================================================

    if (monthlyRate === 0) {

        let totalBonusAmount = 0;

        if (useBonus && bonusAmount > 0) {

            for (
                let month = 1;
                month <= totalMonths;
                month++
            ) {

                if (
                    isBonusMonth(
                        month,
                        bonusCount
                    )
                ) {

                    totalBonusAmount +=
                        bonusAmount;

                }

            }

        }


        monthlyPayment =
            (
                loanAmount -
                totalBonusAmount
            ) /
            totalMonths;


    // ==================================================
    // 金利あり
    // ==================================================

    } else {

        // 通常月返済の現在価値係数

        const annuityFactor =
            (
                1 -
                Math.pow(
                    1 + monthlyRate,
                    -totalMonths
                )
            ) /
            monthlyRate;


        // ボーナス払いの現在価値

        let bonusPresentValue = 0;


        if (
            useBonus &&
            bonusAmount > 0
        ) {

            for (
                let month = 1;
                month <= totalMonths;
                month++
            ) {

                if (
                    isBonusMonth(
                        month,
                        bonusCount
                    )
                ) {

                    bonusPresentValue +=
                        bonusAmount /
                        Math.pow(
                            1 + monthlyRate,
                            month
                        );

                }

            }

        }


        // 通常月の返済額

        monthlyPayment =
            (
                loanAmount -
                bonusPresentValue
            ) /
            annuityFactor;

    }


    // ==================================================
    // ボーナス月返済額
    // ==================================================

    const bonusMonthlyPayment =
        monthlyPayment +
        (
            useBonus
                ? bonusAmount
                : 0
        );


    // ==================================================
    // 実際の返済スケジュールを作成
    // ==================================================

    const schedule =
        calculateSchedule(
            loanAmount,
            monthlyRate,
            totalMonths,
            monthlyPayment,
            bonusAmount,
            bonusCount,
            useBonus
        );


    // ==================================================
    // 実際の返済額を合計
    // ==================================================

    let totalPayment = 0;


    schedule.forEach(
        function (item) {

            totalPayment +=
                item.payment;

        }
    );


    // ==================================================
    // 利息総額
    // ==================================================

    const totalInterest =
        totalPayment -
        loanAmount;


    return {

        monthlyPayment:
            monthlyPayment,

        bonusMonthlyPayment:
            bonusMonthlyPayment,

        totalPayment:
            totalPayment,

        totalInterest:
            totalInterest,

        schedule:
            schedule

    };

}


// ============================================================
// ボーナス月判定
// ============================================================
//
// 年2回 → 6, 12, 18, 24...
// 年1回 → 12, 24, 36...
//
// ============================================================

function isBonusMonth(
    month,
    bonusCount
) {

    if (bonusCount === 2) {

        return month % 6 === 0;

    }


    if (bonusCount === 1) {

        return month % 12 === 0;

    }


    return false;

}


// ============================================================
// 返済スケジュール計算
// ============================================================

function calculateSchedule(
    loanAmount,
    monthlyRate,
    totalMonths,
    monthlyPayment,
    bonusAmount,
    bonusCount,
    useBonus
) {

    const schedule = [];


    let balance =
        loanAmount;


    for (
        let month = 1;
        month <= totalMonths;
        month++
    ) {

        // ==================================================
        // 利息
        // ==================================================

        const interest =
            balance *
            monthlyRate;


        // ==================================================
        // 通常返済
        // ==================================================

        let payment =
            monthlyPayment;


        // ==================================================
        // ボーナス加算
        // ==================================================

        if (
            useBonus &&
            bonusAmount > 0 &&
            isBonusMonth(
                month,
                bonusCount
            )
        ) {

            payment +=
                bonusAmount;

        }


        // ==================================================
        // 最終回調整
        // ==================================================

        if (
            month === totalMonths
        ) {

            payment =
                balance +
                interest;

        }


        // ==================================================
        // 元金
        // ==================================================

        let principal =
            payment -
            interest;


        // ==================================================
        // 元金が残高を超えないように調整
        // ==================================================

        if (principal > balance) {

            principal =
                balance;

            payment =
                principal +
                interest;

        }


        // ==================================================
        // 残高
        // ==================================================

        balance -=
            principal;


        if (balance < 0) {

            balance = 0;

        }


        // ==================================================
        // データ保存
        // ==================================================

        schedule.push({

            month:
                month,

            payment:
                payment,

            principal:
                principal,

            interest:
                interest,

            balance:
                balance

        });

    }


    return schedule;

}


// ============================================================
// 返済予定表
// ============================================================

function createPaymentSchedule(
    loanAmount,
    monthlyRate,
    totalMonths,
    monthlyPayment,
    bonusAmount,
    bonusCount,
    useBonus
) {

    const tableBody =
        document.getElementById(
            "paymentSchedule"
        );


    if (!tableBody) {

        return;

    }


    tableBody.innerHTML =
        "";


    // ==================================================
    // スケジュール取得
    // ==================================================

    const schedule =
        calculateSchedule(
            loanAmount,
            monthlyRate,
            totalMonths,
            monthlyPayment,
            bonusAmount,
            bonusCount,
            useBonus
        );


    // ==================================================
    // グラフデータ
    // ==================================================

    const months = [];
    const balances = [];
    const principals = [];
    const interests = [];


    // ==================================================
    // 表作成
    // ==================================================

    schedule.forEach(
        function (item) {

            months.push(
                item.month
            );


            balances.push(
                Math.round(
                    item.balance
                )
            );


            principals.push(
                Math.round(
                    item.principal
                )
            );


            interests.push(
                Math.round(
                    item.interest
                )
            );


            const row =
                document.createElement(
                    "tr"
                );


            const bonusMark =
                useBonus &&
                isBonusMonth(
                    item.month,
                    bonusCount
                )
                    ? " ★"
                    : "";


            row.innerHTML = `

                <td>
                    ${item.month}${bonusMark}
                </td>

                <td>
                    ${Math.round(
                        item.payment
                    ).toLocaleString()} 円
                </td>

                <td>
                    ${Math.round(
                        item.principal
                    ).toLocaleString()} 円
                </td>

                <td>
                    ${Math.round(
                        item.interest
                    ).toLocaleString()} 円
                </td>

                <td>
                    ${Math.round(
                        item.balance
                    ).toLocaleString()} 円
                </td>

            `;


            tableBody.appendChild(
                row
            );

        }
    );


    // ==================================================
    // グラフ
    // ==================================================

    createBalanceChart(
        months,
        balances
    );


    createInterestChart(
        months,
        principals,
        interests
    );

}


// ============================================================
// 残高グラフ
// ============================================================

function createBalanceChart(
    months,
    balances
) {

    const canvas =
        document.getElementById(
            "balanceChart"
        );


    if (!canvas) {

        return;

    }


    const ctx =
        canvas.getContext(
            "2d"
        );


    // ==================================================
    // 以前のグラフを削除
    // ==================================================

    if (
        balanceChart &&
        typeof balanceChart.destroy ===
        "function"
    ) {

        balanceChart.destroy();

    }


    // ==================================================
    // 新しいグラフ
    // ==================================================

    balanceChart =
        new Chart(
            ctx,
            {

                type: "line",


                data: {

                    labels:
                        months,


                    datasets: [

                        {

                            label:
                                "ローン残高",

                            data:
                                balances,

                            tension:
                                0.2,

                            fill:
                                false

                        }

                    ]

                },


                options: {

                    responsive:
                        true,

                    maintainAspectRatio:
                        false,


                    scales: {

                        x: {

                            title: {

                                display:
                                    true,

                                text:
                                    "返済回数"

                            }

                        },


                        y: {

                            beginAtZero:
                                true,

                            title: {

                                display:
                                    true,

                                text:
                                    "残高（円）"

                            }

                        }

                    }

                }

            }
        );

}


// ============================================================
// 元金・利息グラフ
// ============================================================

function createInterestChart(
    months,
    principals,
    interests
) {

    const canvas =
        document.getElementById(
            "interestChart"
        );


    if (!canvas) {

        return;

    }


    const ctx =
        canvas.getContext(
            "2d"
        );


    // ==================================================
    // 以前のグラフを削除
    // ==================================================

    if (
        interestChart &&
        typeof interestChart.destroy ===
        "function"
    ) {

        interestChart.destroy();

    }


    // ==================================================
    // 新しいグラフ
    // ==================================================

    interestChart =
        new Chart(
            ctx,
            {

                type:
                    "bar",


                data: {

                    labels:
                        months,


                    datasets: [

                        {

                            label:
                                "元金",

                            data:
                                principals

                        },


                        {

                            label:
                                "利息",

                            data:
                                interests

                        }

                    ]

                },


                options: {

                    responsive:
                        true,

                    maintainAspectRatio:
                        false,


                    scales: {

                        x: {

                            title: {

                                display:
                                    true,

                                text:
                                    "返済回数"

                            }

                        },


                        y: {

                            beginAtZero:
                                true,

                            title: {

                                display:
                                    true,

                                text:
                                    "金額（円）"

                            }

                        }

                    }

                }

            }
        );

}


// ============================================================
// 返済期間別比較
// ============================================================

function createComparison(
    loanAmount,
    interestRate
) {

    const periods =
        [3, 5, 7];


    const table =
        document.getElementById(
            "comparisonTable"
        );


    if (!table) {

        return;

    }


    table.innerHTML =
        "";


    periods.forEach(
        function (years) {

            const months =
                years * 12;


            const monthlyRate =
                interestRate /
                100 /
                12;


            // ------------------------------------------
            // ボーナスなしで比較
            // ------------------------------------------

            const result =
                calculateLoan(
                    loanAmount,
                    monthlyRate,
                    months,
                    0,
                    0,
                    false
                );


            const row =
                document.createElement(
                    "tr"
                );


            row.innerHTML = `

                <td>
                    ${years}年
                </td>

                <td>
                    ${Math.round(
                        result.monthlyPayment
                    ).toLocaleString()} 円
                </td>

                <td>
                    ${Math.round(
                        result.totalInterest
                    ).toLocaleString()} 円
                </td>

                <td>
                    ${Math.round(
                        result.totalPayment
                    ).toLocaleString()} 円
                </td>

            `;


            table.appendChild(
                row
            );

        }
    );

}


// ============================================================
// 車の維持費
// ============================================================

function calculateMaintenance(
    monthlyPayment
) {

    const parkingCost =
        Number(
            document.getElementById(
                "parkingCost"
            ).value
        );


    const insuranceCost =
        Number(
            document.getElementById(
                "insuranceCost"
            ).value
        );


    const gasolineCost =
        Number(
            document.getElementById(
                "gasolineCost"
            ).value
        );


    const maintenanceCost =
        Number(
            document.getElementById(
                "maintenanceCost"
            ).value
        );


    const totalCarCost =
        monthlyPayment +
        parkingCost +
        insuranceCost +
        gasolineCost +
        maintenanceCost;


    // ==================================================
    // 表示
    // ==================================================

    const carLoanCost =
        document.getElementById(
            "carLoanCost"
        );


    if (carLoanCost) {

        carLoanCost.textContent =
            Math.round(
                monthlyPayment
            ).toLocaleString();

    }


    const parkingResult =
        document.getElementById(
            "parkingResult"
        );


    if (parkingResult) {

        parkingResult.textContent =
            parkingCost.toLocaleString();

    }


    const insuranceResult =
        document.getElementById(
            "insuranceResult"
        );


    if (insuranceResult) {

        insuranceResult.textContent =
            insuranceCost.toLocaleString();

    }


    const gasolineResult =
        document.getElementById(
            "gasolineResult"
        );


    if (gasolineResult) {

        gasolineResult.textContent =
            gasolineCost.toLocaleString();

    }


    const maintenanceResult =
        document.getElementById(
            "maintenanceResult"
        );


    if (maintenanceResult) {

        maintenanceResult.textContent =
            maintenanceCost.toLocaleString();

    }


    const totalCarCostElement =
        document.getElementById(
            "totalCarCost"
        );


    if (totalCarCostElement) {

        totalCarCostElement.textContent =
            Math.round(
                totalCarCost
            ).toLocaleString();

    }

}


// ============================================================
// 購入診断
// ============================================================

function runDiagnosis(
    monthlyPayment
) {

    // ==================================================
    // 収入
    // ==================================================

    const monthlyIncome =
        Number(
            document.getElementById(
                "monthlyIncome"
            ).value
        );


    // ==================================================
    // 生活費
    // ==================================================

    const housingCost =
        Number(
            document.getElementById(
                "housingCost"
            ).value
        );


    const livingCost =
        Number(
            document.getElementById(
                "livingCost"
            ).value
        );


    const otherCost =
        Number(
            document.getElementById(
                "otherCost"
            ).value
        );


    // ==================================================
    // 車の維持費
    // ==================================================

    const parkingCost =
        Number(
            document.getElementById(
                "parkingCost"
            ).value
        );


    const insuranceCost =
        Number(
            document.getElementById(
                "insuranceCost"
            ).value
        );


    const gasolineCost =
        Number(
            document.getElementById(
                "gasolineCost"
            ).value
        );


    const maintenanceCost =
        Number(
            document.getElementById(
                "maintenanceCost"
            ).value
        );


    // ==================================================
    // 車の総月額
    // ==================================================

    const totalCarCost =
        monthlyPayment +
        parkingCost +
        insuranceCost +
        gasolineCost +
        maintenanceCost;


    // ==================================================
    // 毎月の総支出
    // ==================================================

    const totalMonthlyCost =
        housingCost +
        livingCost +
        otherCost +
        totalCarCost;


    // ==================================================
    // 毎月残るお金
    // ==================================================

    const remainingMoney =
        monthlyIncome -
        totalMonthlyCost;


    // ==================================================
    // 車の負担率
    // ==================================================

    const carBurdenRate =
        monthlyIncome > 0
            ? (
                totalCarCost /
                monthlyIncome *
                100
            )
            : 0;


    // ==================================================
    // 結果表示
    // ==================================================

    const remainingMoneyElement =
        document.getElementById(
            "remainingMoney"
        );


    if (remainingMoneyElement) {

        remainingMoneyElement.textContent =
            Math.round(
                remainingMoney
            ).toLocaleString();

    }


    // ==================================================
    // 負担率
    // ==================================================

    const burdenElement =
        document.getElementById(
            "loanBurdenRate"
        );


    if (burdenElement) {

        burdenElement.textContent =
            carBurdenRate.toFixed(1);

    }


    // ==================================================
    // 診断
    // ==================================================

    const icon =
        document.getElementById(
            "diagnosisIcon"
        );


    const text =
        document.getElementById(
            "diagnosisText"
        );


    const comment =
        document.getElementById(
            "diagnosisComment"
        );


    if (
        !icon ||
        !text ||
        !comment
    ) {

        return;

    }


    // ==================================================
    // 🔴 危険
    // ==================================================

    if (
        remainingMoney < 0
    ) {

        icon.textContent =
            "🔴";


        text.textContent =
            "購入はかなり厳しいです";


        comment.textContent =
            "現在の入力条件では毎月の支出が収入を上回っています。車両価格やローン額を見直しましょう。";

    }


    // ==================================================
    // 🔴 負担大
    // ==================================================

    else if (
        carBurdenRate > 30 ||
        remainingMoney < 30000
    ) {

        icon.textContent =
            "🔴";


        text.textContent =
            "車の負担が大きいです";


        comment.textContent =
            "ローンだけでなく維持費も含めると負担が大きくなっています。もう少し安い車や頭金を増やすことを検討してください。";

    }


    // ==================================================
    // 🟡 注意
    // ==================================================

    else if (
        carBurdenRate > 20 ||
        remainingMoney < 50000
    ) {

        icon.textContent =
            "🟡";


        text.textContent =
            "やや注意が必要です";


        comment.textContent =
            "購入できる可能性はありますが、貯金や急な出費を考えると余裕は大きくありません。";

    }


    // ==================================================
    // 🟢 比較的安全
    // ==================================================

    else {

        icon.textContent =
            "🟢";


        text.textContent =
            "比較的無理のない範囲です";


        comment.textContent =
            "現在の入力条件では、車の購入後も比較的余裕を残せる計算です。";

    }

}