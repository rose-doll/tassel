export const isInstallWanted = ({ hasOffer, isUsed, isInstalled }) => hasOffer && !isUsed && !isInstalled;

export const isHomeScreenAdviceWanted = ({ isAppleTouch, isInstalled }) => isAppleTouch && !isInstalled;

export const cardToShow = (inOrder) => inOrder.find(({ isWanted }) => isWanted) ?? null;
