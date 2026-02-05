
const urlRegex = /(https?:\/\/[a-zA-Z0-9\-._~:/?#\[\]@!$&'()*+,;=%]+)/g;

function testLinkify(text: string) {
    console.log(`\nInput: "${text}"`);
    const parts = text.split(urlRegex);
    parts.forEach((part, i) => {
        if (part.match(urlRegex)) {
            console.log(`  [${i}] LINK: "${part}"`);
        } else {
            if (part !== "") {
                console.log(`  [${i}] TEXT: "${part}"`);
            }
        }
    });
}

testLinkify("https://example.com");
testLinkify("Check out https://google.com.");
testLinkify("これはhttps://example.comです");
testLinkify("Link: http://test.com/path?query=1");
