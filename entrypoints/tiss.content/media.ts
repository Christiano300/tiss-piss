import checkmarkIcon from "/icons/AtIconsCheckmark.svg";
import crossIcon from "/icons/AtIconsCross.svg";
import flagIcon from "/icons/AtIconsFlagTriangular.svg";
import infoIcon from "/icons/AtIconsInfo.svg";
import arrowRightIcon from "/icons/AtIconsArrowRight_green.svg";
import circleCheckIcon from "/icons/CircleCheck.svg";
import speechBubbleIcon from "/icons/AtIconsSpeechBubble.svg";
import starIcon from "/icons/AtIconsStar.svg";
import starTickIcon from "/icons/StarCheck.svg";
import upDownArrowIcon from "/icons/AtIconsArrowDownArrowUp.svg";
import trashIcon from "/icons/AtIconsTrashCan.svg";
import thumbsUpIcon from "/icons/AtIconsThumbsUp.svg";
import pencilIcon from "/icons/AtIconsPencil.svg";
import envelopeIcon from "/icons/AtIconsEnvelope.svg";
import tuwelLogo from "/TUWEL_Logo.svg";
import lectureTubeLogo from "/LectureTube.png";

const icons = {
  check: checkmarkIcon,
  cross: crossIcon,
  flag: flagIcon,
  info: infoIcon,
  "arrow-right": arrowRightIcon,
  "circle-check": circleCheckIcon,
  "speech-bubble": speechBubbleIcon,
  star: starIcon,
  "star-tick": starTickIcon,
  "up-down-arrow": upDownArrowIcon,
  trash: trashIcon,
  "thumbs-up": thumbsUpIcon,
  pencil: pencilIcon,
  envelope: envelopeIcon,
};

const iconReplacements: Record<string, { icon: string; colorLight?: string; colorDark?: string }> =
  {
    "/icons/tick.png": { icon: checkmarkIcon },
    "/icons/cross.png": { icon: crossIcon },
    "/icons/flag-yellow.png": { icon: flagIcon },
    "/icons/info_grey.png": { icon: infoIcon },
    "/icons/arrow-right-green.png": { icon: arrowRightIcon },
    "/icons/tick-circle.png": { icon: circleCheckIcon },
    "/icons/balloons.png": { icon: speechBubbleIcon, colorLight: "#335", colorDark: "#eee" },
    "/icons/star.png": { icon: starIcon, colorLight: "rgb(255, 213, 0)" },
    "/icons/star-tick.png": { icon: starTickIcon, },
    "/icons/move-row.png": { icon: upDownArrowIcon, colorLight: "#335" },
    "/icons/bin--metal.png": { icon: trashIcon, colorLight: "#888" },
    "/icons/thumb-up.png": { icon: thumbsUpIcon },
    "/icons/pencil.png": { icon: pencilIcon },
    "/icons/mail.png": { icon: envelopeIcon, colorLight: "#335" },
  };

const extraReplacements: Record<string, { icon: string; colorLight?: string; colorDark?: string }> =
  {
    "/course/jakarta.faces.resource/tuwel_logo.png": { icon: tuwelLogo },
    "/course/jakarta.faces.resource/lecture_tube_logo.png": { icon: lectureTubeLogo },
  };

const iconSheetReplacements: Record<
  string,
  { icon: string; colorLight?: string; colorDark?: string }
> = {
  "ui-icon-closethick": { icon: crossIcon },
};

export function replaceImageURL(element: HTMLImageElement, baseUrl: string, isLightMode: boolean) {
  if (!baseUrl.startsWith("https://tiss.tuwien.ac.at")) {
    baseUrl = new URL(baseUrl, window.location.origin).toString();
  }
  const src = element.getAttribute("src");
  if (!src) return;
  const relativeSrc = src.startsWith(baseUrl) ? src.substring(baseUrl.length) : src;
  const replacement =
    iconReplacements[relativeSrc] ||
    Object.entries(extraReplacements).find(([key]) => relativeSrc.startsWith(key))?.[1];
  if (replacement) {
    // all the files are in public, so the path is safe
    element.setAttribute("src", browser.runtime.getURL(replacement.icon as any));

    const replacementColor = isLightMode ? replacement.colorLight : replacement.colorDark;
    if (replacementColor) {
      element.style.background = replacementColor;
      element.style.mask = `url(${browser.runtime.getURL(replacement.icon as any)}) center / contain no-repeat`;
      element.style.objectPosition = "calc(1px * infinity)";
    }
  }
}

export function replaceSheetIcon(element: HTMLElement, isLightMode: boolean) {
  const className = Array.from(element.classList).find((cls) =>
    Object.hasOwn(iconSheetReplacements, cls),
  );
  if (!className) return;
  const replacement = iconSheetReplacements[className]!;
  const replacementColor =
    (isLightMode ? replacement.colorLight : replacement.colorDark) || "#8C8A8C";
  if (replacementColor) {
    element.style.background = replacementColor;
    element.style.mask = `url(${browser.runtime.getURL(replacement.icon as any)}) center / contain no-repeat`;
  }
}

export function replaceBackgroundIcon(element: HTMLElement, icon: keyof typeof icons) {
  const iconUrl = browser.runtime.getURL(icons[icon] as any);
  element.style.backgroundImage = `url(${iconUrl})`;
}

export function replaceTuwelLogo(element: HTMLImageElement) {
  element.setAttribute("src", browser.runtime.getURL(tuwelLogo as any));
}
