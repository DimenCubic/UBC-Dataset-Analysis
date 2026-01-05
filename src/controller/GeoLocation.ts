import http from "http";

export async function getLocation(address: string): Promise<{ lat: number; lon: number }> {
	const URL_encoded_adr = encodeURIComponent(address); // Transfer address into URL format
	const url = `http://cs310.students.cs.ubc.ca:11316/api/v1/project_team014/${URL_encoded_adr}`;

	return new Promise((approve, refuse) => {
		// Send a request to our server.
		http
			.get(url, (response) => {
				let result = ""; //data sent back from server.

				response.setEncoding("utf8"); // Make sure all buffer will be transfered into string.

				// Accept data from server. Server will send you pieces of the full result.
				// "data" is the response event name on the response stream.
				response.on("data", (chunk) => {
					result += chunk;
				});

				// Process data after receive all chunks.
				response.on("end", () => {
					try {
						// Parse our string.
						const parsed_result = JSON.parse(result);

						// Based on our parsed result, went to two situations.
						if (parsed_result.error) {
							refuse(parsed_result.error);
						} else {
							approve({ lat: parsed_result.lat, lon: parsed_result.lon });
						}
					} catch {
						refuse("Invalid return data from server");
					}
				});

				// If return stream has some issue, then just turn to false situation.
				response.on("error", refuse);
			})
			.on("error", refuse); // Error on the request procedure.
	});
}
