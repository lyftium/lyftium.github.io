// Keep direct image links available when JavaScript is disabled.
const screenLink = document.querySelector(".screen a");
const screenshot = screenLink.querySelector("img");
const caption = document.querySelector(".screen figcaption");
const choices = Array.from(document.querySelectorAll(".views a"), (link, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = link.textContent;
  button.setAttribute("aria-pressed", String(index === 0));
  button.addEventListener("click", () => {
    choices.forEach(choice => choice.setAttribute("aria-pressed", String(choice === button)));
    screenshot.src = link.href;
    screenshot.alt = link.dataset.alt;
    screenLink.href = link.href;
    document.querySelector(".full-view").href = link.href;
    caption.textContent = link.dataset.caption;
  });
  link.replaceWith(button);
  return button;
});
