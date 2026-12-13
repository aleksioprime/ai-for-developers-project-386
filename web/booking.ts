import { book, type Day, listMeetings, slots } from "./sdk/index.ts";

function dateLabel(date: string) {
  return new Date(date).toLocaleDateString("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
function choice(label: string, selected: boolean, action: () => void) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-pressed", String(selected));
  button.onclick = action;
  return button;
}

export async function booking(container: HTMLElement, meetingId: string) {
  container.innerHTML = `
 <a href="#booking">← Все типы встреч</a>
 <h1>Выберите время</h1>
 <p class="summary"></p>
 <div role="alert"></div>
 <div class="schedule">
   <section>
    <h2>Дата</h2>
    <div class="dates"></div>
    <h2>Время · МСК</h2>
    <div class="times">Загружаем расписание…</div>
   </section>
   <form hidden>
    <h2>Ваша встреча</h2>
    <strong></strong>
    <label>Имя<input name="guest" maxlength="60" required placeholder="Введите псевдоним"></label>
    <button type="submit">Подтвердить запись</button>
   </form>
 </div>`;
  const form = container.querySelector("form");
  const submit = form?.querySelector("button");
  const summary = container.querySelector(".summary");
  const message = container.querySelector('[role="alert"]');
  const dates = container.querySelector(".dates");
  const times = container.querySelector(".times");
  const details = container.querySelector("strong");
  if (!form || !submit || !summary || !message || !dates || !times || !details) return;
  let days: Day[] = [];
  let selected = "";
  let time = "";

  const display = (day: Day, start = "") => {
    selected = day.date;
    time = start;
    dates.replaceChildren(
      ...days.map((d) => {
        const button = choice(dateLabel(d.date), selected === d.date, () => display(d));
        button.dataset.date = d.date;
        return button;
      }),
    );
    times.replaceChildren(...day.times.map((t) => choice(t, time === t, () => display(day, t))));
    if (!day.times.length)
      times.textContent = "На этот день нет свободных слотов. Выберите другую дату.";
    form.hidden = !time;
    details.textContent = `${dateLabel(selected)}, ${time} МСК`;
  };
  const refresh = async () => {
    const { data } = await slots({ query: { meetingId }, throwOnError: true });
    days = data;
    display(days.find((d) => d.date === selected) ?? days[0]);
  };
  try {
    const { data } = await listMeetings({ throwOnError: true });
    const type = data.find((item) => item.id === meetingId);
    if (!type) throw Error("Meeting not found");
    summary.textContent = `${type.title} · ${type.duration} мин`;
    await refresh();
  } catch {
    times.textContent = "";
    message.textContent = "Не удалось открыть расписание. Вернитесь в каталог и повторите выбор.";
    return;
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled || !time) return;
    const guest = String(new FormData(form).get("guest")).trim();
    message.textContent = "";
    submit.disabled = true;
    try {
      const { data, error, response } = await book({
        body: { guest, meetingId, date: selected, time },
      });
      if (!data) {
        message.textContent = error?.message || "Не удалось оформить запись.";
        if (response?.status === 409) {
          form.hidden = true;
          await refresh();
        }
        return;
      }
      container.innerHTML =
        '<small>Готово</small><h1>Запись подтверждена</h1><p></p><a href="#booking">К списку встреч →</a>';
      const confirmation = container.querySelector("p");
      const end = new Date(`${data.date}T${data.time}:00Z`);
      end.setUTCMinutes(end.getUTCMinutes() + data.duration);
      if (confirmation)
        confirmation.textContent = `${data.title} · ${dateLabel(data.date)}, ${data.time}–${end.toISOString().slice(11, 16)} МСК · ${data.guest}`;
    } catch {
      message.textContent =
        "Не удалось связаться с сервером. Проверьте список записей перед повторной попыткой.";
    } finally {
      submit.disabled = false;
    }
  });
}
