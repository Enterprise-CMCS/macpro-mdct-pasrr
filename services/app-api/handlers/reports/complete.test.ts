import { Mock } from "vitest";
import { completeReport } from "./complete";
import { APIGatewayProxyEvent, User } from "../../types/types";
import { canReleaseReport } from "../../utils/authorization";
import { StatusCodes } from "../../libs/response-lib";
import { proxyEvent } from "../../testing/proxyEvent";
import { ReportStatus, UserRoles } from "@pasrr/shared";
import { authenticatedUser } from "../../utils/authentication";
import { sendEmail } from "../../utils/notifications/email";

vi.mock("../../utils/authentication");
vi.mocked(authenticatedUser).mockResolvedValue({
  role: UserRoles.ADMIN,
  state: "PA",
  fullName: "State User",
} as User);

vi.mock("../../utils/authorization", () => ({
  canReleaseReport: vi.fn().mockReturnValue(true),
}));

const mockGet = vi.fn().mockReturnValue({
  id: "mock-report-id",
  status: ReportStatus.SUBMITTED,
  name: "name",
});

vi.mock("../../storage/reports", () => ({
  getReport: () => mockGet(),
  putReport: vi.fn(),
}));

vi.mock("../../utils/notifications/email", () => ({
  sendEmail: vi.fn(),
}));

const testEvent: APIGatewayProxyEvent = {
  ...proxyEvent,
  pathParameters: {
    reportType: "PASRR",
    state: "NJ",
    id: "mock-report-id",
  },
  headers: { "cognito-identity-id": "test" },
};

describe("Test completeReport handler", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("Test missing path params", async () => {
    const badTestEvent = {
      ...proxyEvent,
      pathParameters: {},
    } as APIGatewayProxyEvent;
    const res = await completeReport(badTestEvent);
    expect(res.statusCode).toBe(StatusCodes.BadRequest);
  });

  test("should return 403 if user is not authorized", async () => {
    (canReleaseReport as Mock).mockReturnValueOnce(false);
    const response = await completeReport(testEvent);
    expect(response.statusCode).toBe(StatusCodes.Forbidden);
  });

  test("Test submitted report", async () => {
    const res = await completeReport(testEvent);

    expect(res.statusCode).toBe(StatusCodes.Ok);
    expect(sendEmail).toHaveBeenCalled();
  });
});
