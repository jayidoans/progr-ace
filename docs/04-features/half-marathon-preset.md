# Athlete-selected 21K preset

> **Digantikan** oleh [Preset Latihan Mandiri](self-serve-training-presets.md). Isi di bawah hanya riwayat.

Athletes with an ACTIVE race goal of 20.9–21.2 km can request a 12, 14, or 16-week 21K starter plan. The plan starts on a Monday and ends on race day, including a partial final week when the race is not on Sunday. The selected duration must start no earlier than today. The Athlete supplies 3–5 running days per week, a preferred long-run weekday, current weekly distance, and a recent longest run. The minimum base is 20 km/week and an 8 km recent long run; five-day plans require 25 km/week.

Athletes choose the preset on their Training page. `select_half_marathon_preset` checks the Athlete identity, active goal, dates, running base, and absence of another draft or published program. It locks the goal and creates the program, weeks, prescriptions, distance targets, and choice record in one transaction. The program and weeks are published before the action returns, so the Athlete can open the schedule immediately. No Coach approval is needed. Retrying the same selection cannot create a second active program.

The existing `half_marathon_preset_requests` table records the selected preferences with status `SELECTED` and a program ID. Its older request rows remain historical. Direct table writes remain revoked and RLS limits Athletes to their own records. The former request and Coach review RPCs are removed by the follow-up migration. Coach-created programs still use the existing draft and publication workflow.

Build weeks use easy, steady and long runs on 3–5 selected days. The day after each long run stays free. The eleventh core week tapers, and the last week places a race-distance prescription on the event date. The generated distances are starter suggestions. The preset does not set pace or heart-rate targets, infer performance, adapt to Activity data, or change Claim validation. Coaches can review submitted claims from selected presets through the existing validation queue. Because the schema has no Coach–Athlete assignment, any Coach can review these claims; Coach-created programs retain their author-only review rule.
