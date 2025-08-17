"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSocketMessageType = void 0;
var WebSocketMessageType;
(function (WebSocketMessageType) {
    WebSocketMessageType["PING"] = "ping";
    WebSocketMessageType["PONG"] = "pong";
    WebSocketMessageType["AUTH"] = "auth";
    WebSocketMessageType["TRANSACTION_UPDATE"] = "transaction_update";
    WebSocketMessageType["STAKE_UPDATE"] = "stake_update";
    WebSocketMessageType["EVENT_UPDATE"] = "event_update";
    WebSocketMessageType["ERROR"] = "error";
    WebSocketMessageType["SUCCESS"] = "success";
})(WebSocketMessageType || (exports.WebSocketMessageType = WebSocketMessageType = {}));
//# sourceMappingURL=index.js.map